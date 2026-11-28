import { spawn, serve } from "bun";

const text = (text, marks = {}) => ({ type: "text", text, ...marks });
const paragraph = (...children) => ({ type: "paragraph", children });
const listItem = (...children) => ({ type: "list-item", children });
const PUBLISHED_AT = "2026-05-29T23:22:20.149Z";

const projects = [
  {
    id: 1,
    documentId: "servicepulse-fixture",
    locale: "en",
    publishedAt: PUBLISHED_AT,
    order: 1,
    title: "ServicePulse",
    slug: "servicepulse",
    summary: "A Spring Boot service monitor.",
    categories: ["Backend", "DevOps"],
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
    summary: "A project composed of several services.",
    categories: ["Platform"],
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
    summary: "A project with a single repository component.",
    categories: ["Platform"],
    featured: true,
    repositories: [
      {
        name: "Application",
        url: "https://github.com/portfolio-fixture/application",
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

const cms = serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    switch (url.pathname) {
      case "/api/projects":
        return Response.json({ data: filterByLocale(projects, url) });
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
      default:
        return new Response(null, { status: 404 });
    }
  },
});

const env = {
  ...process.env,
  STRAPI_URL: cms.url.origin,
  STRAPI_API_TOKEN: "",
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
