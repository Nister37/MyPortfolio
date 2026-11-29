import { createReadStream } from "node:fs";
import { copyFile, mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIME_BY_EXT = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".vtt": "text/vtt; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

/**
 * Copies build-time materialized demo video assets into dist/media/demos and
 * serves them with Range support during astro dev.
 */
export function demoVideoAssetsIntegration() {
  const cacheRoot = path.resolve(
    process.cwd(),
    ".astro",
    process.env.DEMO_VIDEO_TEST_BUILD === "true"
      ? "demo-media-test"
      : "demo-media",
  );
  const manifestPath = path.join(cacheRoot, "manifest.json");

  return {
    name: "portfolio-demo-video-assets",
    hooks: {
      "astro:build:start": async () => {
        // Start each build with a fresh manifest so stale assets never copy to dist/.
        await rm(manifestPath, { force: true }).catch(() => {});
      },
      "astro:build:done": async ({ dir }) => {
        let entries = [];
        try {
          const parsed = JSON.parse(await readFile(manifestPath, "utf8"));
          if (Array.isArray(parsed)) {
            entries = parsed.filter((item) => typeof item === "string");
          }
        } catch {
          return;
        }

        const outDir = fileURLToPath(dir);
        for (const relativeAssetPath of entries) {
          if (
            !relativeAssetPath.startsWith("media/demos/") ||
            relativeAssetPath.includes("..")
          ) {
            continue;
          }
          const sourcePath = path.join(cacheRoot, relativeAssetPath);
          const targetPath = path.join(outDir, relativeAssetPath);
          await mkdir(path.dirname(targetPath), { recursive: true });
          await copyFile(sourcePath, targetPath);
        }
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const rawUrl = req.url?.split("?")[0];
          if (!rawUrl || !rawUrl.startsWith("/media/demos/")) {
            next();
            return;
          }

          const rel = rawUrl.replace(/^\/+/, "");
          if (rel.includes("..")) {
            res.statusCode = 400;
            res.end();
            return;
          }

          const filePath = path.join(cacheRoot, rel);
          const info = await stat(filePath).catch(() => null);
          if (!info || !info.isFile()) {
            next();
            return;
          }

          const ext = path.extname(filePath).toLowerCase();
          const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";
          const rangeHeader = req.headers.range;

          res.setHeader("Content-Type", contentType);
          res.setHeader("Accept-Ranges", "bytes");

          if (rangeHeader) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
            if (!match || (!match[1] && !match[2])) {
              res.statusCode = 416;
              res.setHeader("Content-Range", `bytes */${info.size}`);
              res.end();
              return;
            }
            const start = match[1]
              ? Number(match[1])
              : Math.max(0, info.size - Number(match[2]));
            const end =
              match[1] && match[2]
                ? Math.min(Number(match[2]), info.size - 1)
                : info.size - 1;
            if (start >= info.size || start > end) {
              res.statusCode = 416;
              res.setHeader("Content-Range", `bytes */${info.size}`);
              res.end();
              return;
            }
            res.statusCode = 206;
            res.setHeader(
              "Content-Range",
              `bytes ${start}-${end}/${info.size}`,
            );
            res.setHeader("Content-Length", String(end - start + 1));
            createReadStream(filePath, { start, end }).pipe(res);
            return;
          }

          res.statusCode = 200;
          res.setHeader("Content-Length", String(info.size));
          createReadStream(filePath).pipe(res);
        });
      },
    },
  };
}
