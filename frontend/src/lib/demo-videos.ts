import type { Lang } from "../data/site-copy";

export type DemoVideo = {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  posterUrl?: string;
  subtitlesUrl?: string;
  durationSeconds?: number;
  language: Lang;
};

const GITHUB_RELEASE_ASSET_RE =
  /^https:\/\/github\.com\/Nister37\/[A-Za-z0-9_.-]+\/releases\/download\/(?!latest\/)[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.(mp4|webm|vtt|webp|png|jpe?g)$/i;

const GITHUB_COMMIT_ASSET_RE =
  /^https:\/\/raw\.githubusercontent\.com\/Nister37\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/docs?\/demo\/[A-Za-z0-9._-]+\.(mp4|webm|vtt|webp|png|jpe?g)$/i;

const LOCAL_RELEASE_PATH_RE =
  /^\/releases\/download\/(?!latest\/)[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.(mp4|webm|vtt|webp|png|jpe?g)$/i;

const SAFE_ROOT_RELATIVE_RE = /^\/(?!\/)[^\s"'<>]+$/;

function isLoopbackHost(hostname: string): boolean {
  return hostname === "127.0.0.1" || hostname === "localhost";
}

function getAllowedMaterializeOrigin(): string | undefined {
  if (
    typeof process === "undefined" ||
    process.env.DEMO_VIDEO_TEST_BUILD !== "true"
  ) {
    return undefined;
  }
  const raw = process.env.DEMO_VIDEO_MATERIALIZE_ORIGIN?.trim();
  if (!raw) return undefined;
  const parsed = URL.parse(raw);
  if (!parsed) return undefined;
  if (
    parsed.protocol === "https:" ||
    (parsed.protocol === "http:" && isLoopbackHost(parsed.hostname))
  ) {
    return parsed.origin;
  }
  return undefined;
}

export function resolveSafeDemoAssetUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || /[\s\\]/.test(trimmed)) return undefined;

  if (trimmed.startsWith("/")) {
    if (!SAFE_ROOT_RELATIVE_RE.test(trimmed)) return undefined;
    if (trimmed.split("/").some((segment) => segment === "..")) {
      return undefined;
    }
    return trimmed;
  }

  const parsed = URL.parse(trimmed);
  if (!parsed || !parsed.hostname || parsed.username || parsed.password) {
    return undefined;
  }

  if (parsed.protocol === "https:") {
    return parsed.href;
  }

  // Permit local HTTP fixtures only for loopback test/dev origins.
  if (parsed.protocol === "http:" && isLoopbackHost(parsed.hostname)) {
    const allowedOrigin = getAllowedMaterializeOrigin();
    if (
      allowedOrigin === parsed.origin ||
      (typeof process !== "undefined" &&
        process.env.DEMO_VIDEO_ALLOW_LOOPBACK_HTTP === "true")
    ) {
      return parsed.href;
    }
  }

  return undefined;
}

export function isMaterializableDemoAssetUrl(url: string): boolean {
  if (GITHUB_RELEASE_ASSET_RE.test(url) || GITHUB_COMMIT_ASSET_RE.test(url)) {
    return true;
  }

  const allowedOrigin = getAllowedMaterializeOrigin();
  if (!allowedOrigin) return false;
  const parsed = URL.parse(url);
  if (!parsed || parsed.origin !== allowedOrigin) return false;
  return LOCAL_RELEASE_PATH_RE.test(parsed.pathname);
}

function slugifyIdentifier(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function stemFromUrl(url: string): string {
  const pathname = url.startsWith("/")
    ? url.split(/[?#]/)[0]
    : (URL.parse(url)?.pathname ?? "");
  const basename = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const withoutExt = basename.replace(/\.[A-Za-z0-9]+$/, "");
  // Strip build-time content hash prefix (8-16 hex chars + hyphen) if present.
  const withoutHash = withoutExt.replace(/^[0-9a-f]{8,16}-/i, "");
  return slugifyIdentifier(withoutHash);
}

function deriveVideoId(
  title: string,
  videoUrl: string,
  usedIds: Set<string>,
): string {
  const baseId =
    stemFromUrl(videoUrl) || slugifyIdentifier(title) || "demo-video";
  let candidate = baseId;
  let counter = 2;
  while (usedIds.has(candidate)) {
    candidate = `${baseId}-${counter}`;
    counter += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

export function normalizeDemoVideos(value: unknown): DemoVideo[] {
  if (!Array.isArray(value)) return [];

  const usedIds = new Set<string>();

  return value.flatMap((entry: unknown): DemoVideo[] => {
    if (!entry || typeof entry !== "object") return [];
    const {
      title,
      description,
      videoUrl,
      posterUrl,
      subtitlesUrl,
      durationSeconds,
      language,
    } = entry as Record<string, unknown>;

    if (typeof title !== "string" || !title.trim()) return [];
    const safeVideoUrl = resolveSafeDemoAssetUrl(videoUrl);
    if (!safeVideoUrl) return [];

    const safePosterUrl = resolveSafeDemoAssetUrl(posterUrl);
    const safeSubtitlesUrl = resolveSafeDemoAssetUrl(subtitlesUrl);
    const normalizedDuration =
      typeof durationSeconds === "number" &&
      Number.isFinite(durationSeconds) &&
      durationSeconds >= 1
        ? Math.round(durationSeconds)
        : undefined;
    const normalizedLanguage: Lang = language === "pl" ? "pl" : "en";
    const trimmedTitle = title.trim();

    return [
      {
        id: deriveVideoId(trimmedTitle, safeVideoUrl, usedIds),
        title: trimmedTitle,
        description:
          typeof description === "string"
            ? description.trim() || undefined
            : undefined,
        videoUrl: safeVideoUrl,
        posterUrl: safePosterUrl,
        subtitlesUrl: safeSubtitlesUrl,
        durationSeconds: normalizedDuration,
        language: normalizedLanguage,
      },
    ];
  });
}

export function formatVideoDuration(
  durationSeconds?: number,
): string | undefined {
  if (
    typeof durationSeconds !== "number" ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 1
  ) {
    return undefined;
  }

  const total = Math.round(durationSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const paddedSeconds = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`;
  }
  return `${minutes}:${paddedSeconds}`;
}
