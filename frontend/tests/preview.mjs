import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, serve } from "bun";
import demoAssets from "./fixtures/demo-assets.json" with { type: "json" };

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
);
const sampleDemoMp4 = readFileSync(path.join(fixturesDir, "sample-demo.mp4"));
const samplePosterWebp = readFileSync(
  path.join(fixturesDir, "sample-poster.webp"),
);
const sampleDemoVtt = readFileSync(
  path.join(fixturesDir, "sample-demo.vtt"),
  "utf8",
);

const RELEASE_ORIGIN_TOKEN = "__FIXTURE_ORIGIN__";

const text = (text, marks = {}) => ({ type: "text", text, ...marks });
const paragraph = (...children) => ({ type: "paragraph", children });
const listItem = (...children) => ({ type: "list-item", children });
const PUBLISHED_AT = "2026-05-29T23:22:20.149Z";

const privateAirFreightDir = path.join(fixturesDir, "private-air-freight");
const localMediaDir = process.env.DEMO_VIDEO_FIXTURE_MEDIA_DIR;
const demoAssetPaths = new Map();

function fixtureDemoVideo(demo) {
  const prefix = `${demo.id}-demo-v3`;
  const files = [
    [`${prefix}.mp4`, "sample-demo.mp4"],
    [`${prefix}${demo.posterSuffix}`, "sample-poster.webp"],
    [`${prefix}.vtt`, "sample-demo.vtt"],
  ];
  const urls = files.map(([name, sample]) => {
    const local = localMediaDir
      ? path.join(localMediaDir, demo.id, "output", name)
      : path.join(privateAirFreightDir, name);
    if (localMediaDir && !existsSync(local)) {
      throw new Error(`Missing demo fixture: ${demo.id}/output/${name}`);
    }
    const route = `/releases/download/v3/${name}`;
    demoAssetPaths.set(
      route,
      existsSync(local) ? local : path.join(fixturesDir, sample),
    );
    return RELEASE_ORIGIN_TOKEN + route;
  });
  const [videoUrl, posterUrl, subtitlesUrl] = urls;
  return {
    title: `${demo.name} walkthrough`,
    videoUrl,
    posterUrl,
    subtitlesUrl,
    language: "en",
    ...(localMediaDir ? { durationSeconds: demo.durationSeconds } : {}),
  };
}

const projects = [
  {
    id: 100,
    documentId: "air-freight-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    title: "Air Freight Operations",
    slug: "air-freight-operations",
    summary: "Flight operations and cargo load planning.",
    demoVideos: [fixtureDemoVideo(demoAssets[0])],
  },
  {
    id: 1,
    documentId: "servicepulse-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 1,
    title: "ServicePulse",
    slug: "servicepulse",
    summary: "A Spring Boot service monitor.",
    categories: ["Backend", "DevOps", "Spring Boot"],
    stack: [
      "Java 21",
      "Spring Boot",
      "Spring Data JPA",
      "PostgreSQL",
      "Redis",
      "Docker Compose",
      "Caddy",
      "Thymeleaf",
    ],
    highlights: ["HTTP endpoint monitoring"],
    githubUrl: "https://github.com/Nister37/ServicePulse",
    demoVideos: localMediaDir
      ? [fixtureDemoVideo(demoAssets.find(({ id }) => id === "servicepulse"))]
      : [
          {
            title: "ServicePulse walkthrough",
            videoUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-walkthrough.mp4`,
            language: "en",
          },
        ],
    featured: true,
    problem: [
      paragraph(
        text("Monitor "),
        text("endpoint history", { bold: true, italic: true }),
        text(" with "),
        {
          type: "link",
          url: "/blog/",
          children: [text("operational notes", { code: true })],
        },
      ),
    ],
    myRole: "Built the dashboard and deployment scripts.",
    architecture: [
      { type: "heading", level: 3, children: [text("Container layout")] },
      {
        type: "list",
        format: "ordered",
        children: [
          listItem(text("Caddy")),
          {
            type: "list",
            format: "unordered",
            children: [listItem(text("Spring Boot container"))],
          },
        ],
      },
      {
        type: "image",
        image: {
          url: "/uploads/diagram.png",
          alternativeText: "Deployment diagram",
          width: 1,
          height: 1,
        },
        children: [text("")],
      },
    ],
    hardestProblem: [
      null,
      { type: "paragraph", children: null },
      { type: "future-block", children: [text("Unsupported content")] },
      { type: "quote", children: [text("Keep HTTPS termination at Caddy.")] },
      {
        type: "code",
        language: "bash",
        children: [text('curl -fsS "$HEALTH_URL"')],
      },
    ],
    lessonsLearned: [
      paragraph(text("<script>window.contentRan = true</script>")),
      paragraph({
        type: "link",
        url: "java\tscript:window.contentRan=true",
        children: [text("Unsafe link label")],
      }),
      { type: "image", image: { url: "javascript:window.contentRan=true" } },
    ],
  },
  {
    id: 2,
    documentId: "second-project-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 2,
    title: "Example project",
    slug: "example-project",
    developmentStatus: "completed",
    summary: "A project without repository and demo links.",
    categories: ["Web"],
    stack: ["Astro"],
    featured: true,
    githubUrl: " ",
    liveUrl: "javascript:window.contentRan=true",
    repositories: [
      { name: "Unsafe", url: "javascript:window.contentRan=true" },
      { name: "Wrong host", url: "https://github.com.example.org/test/repo" },
    ],
    demoVideos: [
      {
        title: "Unsafe scheme",
        videoUrl: "javascript:window.contentRan=true",
        language: "en",
      },
      {
        title: "Insecure external HTTP",
        videoUrl: "http://insecure.example.com/demo.mp4",
        language: "en",
      },
      {
        title: "Protocol relative",
        videoUrl: "//evil.example.com/demo.mp4",
        language: "en",
      },
      {
        title: "   ",
        videoUrl: "/media/demos/blank-title.mp4",
        language: "en",
      },
    ],
    problem: [{ type: "paragraph", children: [text(" ")] }],
    myRole: null,
    architecture:
      '<p>Legacy <strong>HTML</strong> with <a href="javascript:void(0)">a link</a>.</p><img src="/favicon.svg" onerror="window.contentRan=true"><script>window.contentRan=true</script>',
    lessonsLearned: { type: "unexpected-root" },
  },
  {
    id: 6,
    documentId: "multiple-repositories-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 3,
    title: "Repository showcase",
    slug: "repository-showcase",
    developmentStatus: "in-progress",
    summary: "A project composed of several services.",
    categories: ["Platform", "Hackathon project"],
    featured: true,
    githubUrl: "https://github.com/portfolio-fixture/legacy",
    repositories: [
      {
        name: "Backend",
        url: "https://github.com/portfolio-fixture/backend",
        description: "Spring Boot · Domain logic",
      },
      { name: "Unsafe link", url: "javascript:window.contentRan=true" },
      {
        name: "Frontend application with a long repository name",
        url: "https://github.com/portfolio-fixture/frontend",
      },
      {
        name: "Infrastructure",
        url: "https://github.com/portfolio-fixture/infrastructure",
        description: "Docker · Deployment",
      },
    ],
  },
  {
    id: 7,
    documentId: "single-repository-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 4,
    title: "Single repository project",
    slug: "single-repository-project",
    developmentStatus: null,
    summary: "A project with a single repository component.",
    categories: ["Platform"],
    featured: true,
    repositories: [
      {
        name: "Application",
        url: "https://github.com/portfolio-fixture/application",
      },
    ],
    demoVideos: [
      {
        title: "Unavailable Walkthrough Clip",
        description: "Simulates a missing video asset for fallback testing.",
        videoUrl: "/media/demos/unavailable-404.mp4",
        posterUrl: "/media/demos/unavailable-poster-404.webp",
        durationSeconds: 75,
        language: "en",
      },
    ],
  },
  {
    id: 8,
    documentId: "bilingual-project-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 5,
    title: "Localized Case Study",
    slug: "localized-case-study",
    summary: "English summary of a bilingual multi-repository case study.",
    categories: ["Backend", "Distributed Systems"],
    stack: ["Java 25", "Spring Boot", "React 19"],
    highlights: ["English highlight item"],
    featured: false,
    problem: [paragraph(text("English problem statement."))],
    myRole: [paragraph(text("English role overview."))],
    architecture: [
      paragraph(text("English architecture description.")),
      {
        type: "code",
        language: "mermaid",
        children: [text('flowchart LR\n    UI["Web UI"] --> API["Core API"]')],
      },
    ],
    hardestProblem: [paragraph(text("English hardest technical problem."))],
    lessonsLearned: [paragraph(text("English lessons learned."))],
    repositories: [
      {
        name: "Backend",
        url: "https://github.com/portfolio-fixture/localized-backend",
        description: "Spring Boot · Core API",
      },
      {
        name: "Frontend",
        url: "https://github.com/portfolio-fixture/localized-frontend",
        description: "React 19 · Web client",
      },
    ],
    demoVideos: [
      {
        title: "End-to-End Platform Walkthrough",
        description:
          "English walkthrough showing authenticated operations and event-driven validation.",
        videoUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-walkthrough.mp4`,
        posterUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-poster.webp`,
        subtitlesUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-subtitles.vtt`,
        durationSeconds: 159,
        language: "en",
      },
      {
        title: "Unsafe Video Entry",
        videoUrl: "javascript:window.contentRan=true",
        language: "en",
      },
      {
        title: "Architecture Deep Dive Clip",
        description: "Second clip without poster or subtitles.",
        videoUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/architecture-clip.mp4`,
        posterUrl: "javascript:window.contentRan=true",
        durationSeconds: 45,
        language: "en",
      },
    ],
  },
  {
    id: 9,
    documentId: "bilingual-project-fixture",
    locale: "pl",
    publishedAt: PUBLISHED_AT,
    order: 5,
    title: "Zlokalizowane Studium Przypadku",
    slug: "zlokalizowane-studium",
    summary: "Polskie podsumowanie dwujęzycznego studium przypadku.",
    categories: ["Backend", "Systemy rozproszone"],
    stack: ["Java 25", "Spring Boot", "React 19"],
    highlights: ["Polski kluczowy punkt techniczny"],
    featured: false,
    problem: [paragraph(text("Polski opis problemu."))],
    myRole: [paragraph(text("Polski opis mojej roli."))],
    architecture: [
      paragraph(text("Polski opis architektury systemu.")),
      {
        type: "code",
        language: "mermaid",
        children: [text('flowchart LR\n    UI["Web UI"] --> API["Core API"]')],
      },
    ],
    hardestProblem: [paragraph(text("Polski opis najtrudniejszego problemu."))],
    lessonsLearned: [paragraph(text("Polskie wnioski inżynierskie."))],
    repositories: [
      {
        name: "Backend",
        url: "https://github.com/portfolio-fixture/localized-backend",
        description: "Spring Boot · Rdzeń API",
      },
      {
        name: "Frontend",
        url: "https://github.com/portfolio-fixture/localized-frontend",
        description: "React 19 · Klient webowy",
      },
    ],
    demoVideos: [
      {
        title: "Prezentacja działania platformy",
        description:
          "Polski opis prezentacji pokazującej logowanie, zdarzenia i walidację.",
        videoUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-walkthrough.mp4`,
        posterUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-poster.webp`,
        subtitlesUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/primary-subtitles.vtt`,
        durationSeconds: 159,
        language: "en",
      },
      {
        title: "Przegląd architektury",
        description: "Drugi materiał bez miniatury i napisów.",
        videoUrl: `${RELEASE_ORIGIN_TOKEN}/releases/download/v1/architecture-clip.mp4`,
        durationSeconds: 45,
        language: "en",
      },
    ],
  },
  {
    id: 10,
    documentId: "draft-project-fixture",
    locale: "en",
    publishedAt: null,
    order: 6,
    title: "Unpublished Draft Project",
    slug: "unpublished-draft-project",
    summary: "This unpublished draft must never appear in static builds.",
    categories: ["Internal"],
    stack: ["Secret"],
    featured: true,
  },
  {
    id: 11,
    documentId: "draft-project-fixture",
    locale: "pl",
    publishedAt: null,
    order: 6,
    title: "Nieopublikowany Szkic Projektu",
    slug: "unpublished-draft-project",
    summary: "Ten szkic nie może pojawić się na stronie.",
    categories: ["Internal"],
    stack: ["Secret"],
    featured: true,
  },
];

if (localMediaDir) {
  for (const demo of demoAssets.filter(
    ({ id }) => id !== "air-freight" && id !== "servicepulse",
  )) {
    projects.push({
      documentId: `${demo.id}-demo-fixture`,
      locale: "en",
      publishedAt: PUBLISHED_AT,
      slug: demo.slug,
      title: demo.name,
      summary: `Local playback verification for ${demo.name}.`,
      demoVideos: [fixtureDemoVideo(demo)],
    });
  }
  for (const [slug, title] of [
    ["catsos", "CatSOS"],
    ["packplay", "PackPlay"],
  ]) {
    projects.push({
      documentId: `${slug}-no-demo-fixture`,
      locale: "en",
      publishedAt: PUBLISHED_AT,
      slug,
      title,
      summary: "A case study without a configured walkthrough.",
      demoVideos: [],
    });
  }
}

const posts = [
  {
    id: 3,
    documentId: "deployment-post-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    translationKey: "deployment",
    title: "Deployment notes",
    slug: "deployment-notes",
    description: "Deployment notes in English.",
    language: "en",
    publishedAtCustom: "2026-05-01",
    featured: true,
    content: [
      paragraph(text("The English post body.")),
      ...Array.from({ length: 32 }, (_, index) =>
        paragraph(text(`Deployment note ${index + 1} for the service.`)),
      ),
      { type: "code", children: [text("mermaid\nflowchart TD\nA --> B")] },
    ],
  },
  {
    id: 4,
    documentId: "deployment-post-fixture",
    locale: "pl",
    publishedAt: PUBLISHED_AT,
    translationKey: "deployment",
    title: "Notatki wdrożeniowe",
    slug: "notatki-wdrozeniowe",
    description: "Notatki o wdrożeniu.",
    language: "pl",
    publishedAtCustom: "2026-05-01",
    content: [paragraph(text("Treść artykułu po polsku."))],
  },
  {
    id: 5,
    documentId: "empty-post-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    title: "Empty post",
    slug: "empty-post",
    description: "A post with an explicitly empty body.",
    language: "en",
    publishedAtCustom: "2026-04-01",
    content: [],
  },
  {
    id: 12,
    documentId: "draft-post-fixture",
    locale: "en",
    publishedAt: null,
    title: "Unpublished Draft Post",
    slug: "unpublished-draft-post",
    description: "Must not leak to English or Polish blog routes.",
    language: "en",
    publishedAtCustom: "2026-06-01",
    content: [paragraph(text("Draft secret body."))],
  },
  {
    id: 13,
    documentId: "draft-post-fixture",
    locale: "pl",
    publishedAt: null,
    title: "Nieopublikowany Szkic Wpisu",
    slug: "unpublished-draft-post",
    description: "Nie może wyciec na polską stronę.",
    language: "pl",
    publishedAtCustom: "2026-06-01",
    content: [paragraph(text("Tajny szkic."))],
  },
];

function filterByLocale(items, url) {
  const locale = url.searchParams.get("locale") ?? "en";
  return items.filter(
    (item) => (item.locale ?? item.language ?? "en") === locale,
  );
}

function hydrateFixtureOrigin(items, origin) {
  return items.map((item) => {
    if (!Array.isArray(item.demoVideos)) return item;
    return {
      ...item,
      demoVideos: item.demoVideos.map((video) => ({
        ...video,
        videoUrl:
          typeof video.videoUrl === "string"
            ? video.videoUrl.replaceAll(RELEASE_ORIGIN_TOKEN, origin)
            : video.videoUrl,
        posterUrl:
          typeof video.posterUrl === "string"
            ? video.posterUrl.replaceAll(RELEASE_ORIGIN_TOKEN, origin)
            : video.posterUrl,
        subtitlesUrl:
          typeof video.subtitlesUrl === "string"
            ? video.subtitlesUrl.replaceAll(RELEASE_ORIGIN_TOKEN, origin)
            : video.subtitlesUrl,
      })),
    };
  });
}

const cms = serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    const demoAsset = demoAssetPaths.get(url.pathname);
    if (demoAsset) return new Response(readFileSync(demoAsset));
    switch (url.pathname) {
      case "/api/projects":
        return Response.json({
          data: hydrateFixtureOrigin(filterByLocale(projects, url), url.origin),
        });
      case "/api/blog-posts":
        return Response.json({ data: filterByLocale(posts, url) });
      case "/api/certificates":
        return Response.json({ data: [] });
      case "/uploads/diagram.png":
        return new Response(
          Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jrP0AAAAASUVORK5CYII=",
            "base64",
          ),
          { headers: { "Content-Type": "image/png" } },
        );
      case "/releases/download/v1/primary-walkthrough.mp4":
        return Response.redirect(new URL("/release-assets/primary.mp4", url));
      case "/release-assets/primary.mp4":
      case "/releases/download/v1/architecture-clip.mp4":
        return new Response(sampleDemoMp4, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": "attachment",
          },
        });
      case "/releases/download/v1/primary-poster.webp":
        return new Response(samplePosterWebp, {
          headers: { "Content-Type": "application/octet-stream" },
        });
      case "/releases/download/v1/primary-subtitles.vtt":
        return new Response(sampleDemoVtt, {
          headers: { "Content-Type": "application/octet-stream" },
        });
      default:
        return new Response(null, { status: 404 });
    }
  },
});

const env = {
  ...process.env,
  DEMO_VIDEO_REFRESH: "true",
  DEMO_VIDEO_TEST_BUILD: "true",
  STRAPI_URL: cms.url.origin,
  STRAPI_API_TOKEN: "",
  DEMO_VIDEO_MATERIALIZE_ORIGIN: cms.url.origin,
};
const cwd = process.cwd();
const run = (args) =>
  spawn([process.execPath, "run", ...args], {
    cwd,
    env,
    stdout: "inherit",
    stderr: "inherit",
  });

try {
  if (await run(["build"]).exited) process.exit(1);
  process.exitCode = await run([
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    process.argv[2] ?? "4173",
  ]).exited;
} finally {
  cms.stop();
}
