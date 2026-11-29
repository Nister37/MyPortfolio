import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/umami-production-59f2.up.railway.app/**", (route) =>
    route.abort(),
  );
});

for (const { prefix, headings } of [
  {
    prefix: "",
    headings: [
      "Problem",
      "My role",
      "Architecture",
      "Hardest technical problem",
      "What I learned",
    ],
  },
  {
    prefix: "/pl",
    headings: [
      "Problem",
      "Moja rola",
      "Architektura",
      "Najtrudniejszy problem techniczny",
      "Wnioski",
    ],
  },
]) {
  test(`renders all ServicePulse content for ${prefix || "en"}`, async ({
    page,
  }) => {
    await page.goto(`${prefix}/projects/servicepulse/`);
    const main = page.getByRole("main");
    for (const heading of headings) {
      const section = main.getByRole("heading", { name: heading, exact: true });
      await expect(section).toBeVisible();
      await expect(section.locator("+ div")).not.toBeEmpty();
    }
    await expect(main.locator("em strong")).toHaveText("endpoint history");
    await expect(
      main.getByRole("link", { name: "operational notes" }).locator("code"),
    ).toHaveText("operational notes");
    await expect(main).toContainText(
      "Built the dashboard and deployment scripts.",
    );
    await expect(main.locator("ol li ul li")).toHaveText(
      "Spring Boot container",
    );
    await expect(main.locator("ol > li")).toHaveCount(1);
    const image = main.getByRole("img", { name: "Deployment diagram" });
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
      )
      .toBe(1);
    await expect(main.locator("blockquote")).toHaveText(
      "Keep HTTPS termination at Caddy.",
    );
    await expect(main.locator("pre code.language-bash")).toHaveText(
      'curl -fsS "$HEALTH_URL"',
    );
    await expect(main).toContainText(
      "<script>window.contentRan = true</script>",
    );
    await expect(main).toContainText("Unsafe link label");
    await expect(
      main.getByRole("link", { name: "Unsafe link label" }),
    ).toHaveCount(0);
    const richText = main.locator(".prose-portfolio");
    await expect(richText).toHaveCount(headings.length);
    await expect(
      richText.locator(
        'script, [onerror], [href^="javascript:"], [src^="javascript:"]',
      ),
    ).toHaveCount(0);
    await expect(main).not.toContainText(
      /Unsupported content|\[object Object\]|undefined|null/,
    );
  });
}

test("preserves safe legacy HTML and omits empty and missing sections", async ({
  page,
}) => {
  await page.goto("/projects/example-project/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Architecture",
  ]);
  await expect(main.locator("strong")).toHaveText("HTML");
  await expect(
    main.locator("[onerror], script, a[href^='javascript:']"),
  ).toHaveCount(0);
  await expect(main).not.toContainText(/\[object Object\]|undefined|null/);
});

test("renders blog Blocks and Mermaid, switches translated slugs, and handles empty content", async ({
  page,
}) => {
  await page.goto("/blog/deployment-notes/");
  const main = page.getByRole("main");
  await expect(main).toContainText("The English post body.");
  const diagram = main.locator("pre.mermaid");
  await expect(diagram).toContainText("flowchart TD");
  await expect(diagram.locator("svg")).toHaveCount(0);
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram.locator("svg")).toBeVisible();
  const darkDiagram = await diagram.innerHTML();
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "portfolio-light";
  });
  await expect.poll(() => diagram.innerHTML()).not.toBe(darkDiagram);
  await expect(diagram.locator("svg")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .getByRole("link", { name: "PL", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL("/pl/blog/notatki-wdrozeniowe/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(main).toContainText("Treść artykułu po polsku.");
  await expect(main).not.toContainText("[object Object]");
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL("/blog/deployment-notes/");

  await page.goto("/blog/empty-post/");
  await expect(main.locator(".prose-portfolio")).toHaveCount(0);
  await expect(main).toContainText("Full article content will appear here");
});

test("keeps the hero gradient and skips the shader download without WebGPU", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", { value: undefined });
  });
  const shaderRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/PaintFlowShader\.[^/]+\.js$/.test(new URL(request.url()).pathname)) {
      shaderRequests.push(request.url());
    }
  });
  await page.goto("/");
  await page.waitForFunction(() => window.__portfolioShaderReady);
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  await expect(page.locator(".paint-flow-fallback")).toBeVisible();
  await expect(page.locator(".paint-flow-canvas")).toHaveCount(0);
  expect(shaderRequests).toEqual([]);
});
