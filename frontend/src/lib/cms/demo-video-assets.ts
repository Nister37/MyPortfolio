import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { isMaterializableDemoAssetUrl, type DemoVideo } from "../demo-videos";
import { base } from "../url";

type AssetKind = "video" | "poster" | "subtitles";

const MAX_BYTES: Record<AssetKind, number> = {
  video: 50 * 1024 * 1024,
  poster: 5 * 1024 * 1024,
  subtitles: 1 * 1024 * 1024,
};

const TIMEOUT_MS: Record<AssetKind, number> = {
  video: 30_000,
  poster: 15_000,
  subtitles: 15_000,
};

const CACHE_ROOT = path.resolve(
  process.cwd(),
  ".astro",
  process.env.DEMO_VIDEO_TEST_BUILD === "true"
    ? "demo-media-test"
    : "demo-media",
);
const MANIFEST_PATH = path.join(CACHE_ROOT, "manifest.json");

const inFlightDownloads = new Map<string, Promise<string>>();
let manifestQueue: Promise<void> = Promise.resolve();

function sanitizeSegment(input: string, fallback: string): string {
  const cleaned = input
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

function hasValidSignature(
  bytes: Uint8Array,
  filename: string,
  kind: AssetKind,
): boolean {
  const ext = path.extname(filename).toLowerCase();
  if (bytes.length === 0) return false;

  if (kind === "video") {
    if (ext === ".mp4") {
      // ISO BMFF MP4 files carry the "ftyp" box type at bytes 4..7.
      return (
        bytes.length >= 12 &&
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70
      );
    }
    if (ext === ".webm") {
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3
      );
    }
    return false;
  }

  if (kind === "subtitles") {
    if (ext !== ".vtt") return false;
    const head = new TextDecoder("utf-8", { fatal: false })
      .decode(bytes.subarray(0, 64))
      .replace(/^\uFEFF/, "")
      .trimStart();
    return head.startsWith("WEBVTT");
  }

  if (kind === "poster") {
    if (ext === ".png") {
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47
      );
    }
    if (ext === ".webp") {
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    }
    if (ext === ".jpg" || ext === ".jpeg") {
      return (
        bytes.length >= 3 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
      );
    }
    return false;
  }

  return false;
}

async function readResponseWithLimit(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array> {
  const declaredLength = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new Error(
      `Asset exceeds size limit (${declaredLength} > ${maxBytes} bytes).`,
    );
  }

  if (!response.body) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new Error(
        `Asset exceeds size limit (${buffer.byteLength} > ${maxBytes} bytes).`,
      );
    }
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(
        `Asset exceeds size limit (${total} > ${maxBytes} bytes).`,
      );
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

function recordManifestEntry(relativeAssetPath: string): Promise<void> {
  manifestQueue = manifestQueue.then(async () => {
    await mkdir(CACHE_ROOT, { recursive: true });
    let entries: string[] = [];
    try {
      const existing = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
      if (Array.isArray(existing)) {
        entries = existing.filter(
          (item): item is string => typeof item === "string",
        );
      }
    } catch {
      // Manifest starts fresh per build.
    }

    if (!entries.includes(relativeAssetPath)) {
      entries.push(relativeAssetPath);
      await writeFile(MANIFEST_PATH, JSON.stringify(entries, null, 2), "utf8");
    }
  });
  return manifestQueue;
}

async function materializeSingleAsset(
  url: string,
  kind: AssetKind,
): Promise<string> {
  if (url.startsWith("/")) {
    return `${base}${url.replace(/^\/+/, "")}`;
  }

  if (
    process.env.DEMO_VIDEO_MATERIALIZE === "false" ||
    !isMaterializableDemoAssetUrl(url)
  ) {
    return url;
  }

  const cacheKey = `${kind}::${url}`;
  const existingPromise = inFlightDownloads.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const parsed = new URL(url);
    const rawName =
      parsed.pathname.split("/").filter(Boolean).at(-1) ?? "asset";
    const safeName = sanitizeSegment(rawName, "asset");
    const shortHash = createHash("sha256")
      .update(url)
      .digest("hex")
      .slice(0, 12);
    const relativeAssetPath = `media/demos/${shortHash}-${safeName}`;
    const cacheFilePath = path.join(CACHE_ROOT, relativeAssetPath);

    try {
      const cachedStat = await stat(cacheFilePath).catch(() => null);
      if (
        cachedStat &&
        cachedStat.isFile() &&
        cachedStat.size > 0 &&
        process.env.DEMO_VIDEO_REFRESH !== "true"
      ) {
        await recordManifestEntry(relativeAssetPath);
        return `${base}${relativeAssetPath}`;
      }

      const response = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS[kind]),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const bytes = await readResponseWithLimit(response, MAX_BYTES[kind]);
      if (!hasValidSignature(bytes, safeName, kind)) {
        throw new Error(`Unexpected file signature for ${safeName}`);
      }

      await mkdir(path.dirname(cacheFilePath), { recursive: true });
      await writeFile(cacheFilePath, bytes);
      await recordManifestEntry(relativeAssetPath);
      return `${base}${relativeAssetPath}`;
    } catch (error) {
      console.warn(
        `[demo-videos] Could not materialize ${kind} asset (${url}); keeping original URL.`,
        error instanceof Error ? error.message : error,
      );
      return url;
    }
  })();

  inFlightDownloads.set(cacheKey, task);
  return task;
}

export async function materializeProjectDemoVideos(
  videos: DemoVideo[],
): Promise<DemoVideo[]> {
  if (videos.length === 0) return videos;

  return Promise.all(
    videos.map(async (video) => {
      const [videoUrl, posterUrl, subtitlesUrl] = await Promise.all([
        materializeSingleAsset(video.videoUrl, "video"),
        video.posterUrl
          ? materializeSingleAsset(video.posterUrl, "poster")
          : Promise.resolve(undefined),
        video.subtitlesUrl
          ? materializeSingleAsset(video.subtitlesUrl, "subtitles")
          : Promise.resolve(undefined),
      ]);

      return {
        ...video,
        videoUrl,
        posterUrl,
        subtitlesUrl,
      };
    }),
  );
}
