import { spawn, serve } from "bun";

const text = (text, marks = {}) => ({ type: "text", text, ...marks });
const paragraph = (...children) => ({ type: "paragraph", children });
const listItem = (...children) => ({ type: "list-item", children });
const projects = [
  {
    id: 1,
    documentId: "servicepulse-fixture",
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
];

const posts = [
  {
    id: 3,
    documentId: "english-post-fixture",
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
    documentId: "polish-post-fixture",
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
    title: "Empty post",
    slug: "empty-post",
    description: "A post with an explicitly empty body.",
    language: "en",
    content: [],
  },
];

const cms = serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    switch (new URL(request.url).pathname) {
      case "/api/projects":
        return Response.json({ data: projects });
      case "/api/blog-posts":
        return Response.json({ data: posts });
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
