import { expect, test } from "@playwright/test";

const tracker = "https://umami-production-59f2.up.railway.app";
const fixtureRepositories = "https://github.com/portfolio-fixture";
const siteOrigin = "https://pawelryfiak.is-a.dev";

test.beforeEach(async ({ context }) => {
  await context.route(`${tracker}/**`, (route) => route.abort());
  await context.route(`${fixtureRepositories}/**`, (route) =>
    route.fulfill({ body: "Fixture repository" }),
  );
});

test("renders localized EN and PL project listings without duplicates or draft leaks", async ({
  page,
}) => {
  await page.goto("/projects/");
  const enCards = page.locator("article.project-strip-card");
  const expectedProjects = process.env.DEMO_VIDEO_FIXTURE_MEDIA_DIR ? 9 : 6;
  await expect(enCards).toHaveCount(expectedProjects);
  await expect(
    page.getByRole("heading", { name: "Localized Case Study", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Zlokalizowane Studium Przypadku",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(page.getByRole("main")).not.toContainText(
    "Unpublished Draft Project",
  );

  await page.goto("/pl/projects/");
  const plCards = page.locator("article.project-strip-card");
  await expect(plCards).toHaveCount(expectedProjects);
  await expect(
    page.getByRole("heading", {
      name: "Zlokalizowane Studium Przypadku",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Localized Case Study", exact: true }),
  ).toHaveCount(0);
  // Missing PL localizations fall back cleanly to published EN records.
  await expect(
    page.getByRole("heading", { name: "ServicePulse", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(
    /Unpublished Draft Project|Nieopublikowany Szkic Projektu/,
  );

  // Unpublished draft routes must not be generated.
  const enDraftRes = await page.request.get(
    "/projects/unpublished-draft-project/",
  );
  const plDraftRes = await page.request.get(
    "/pl/projects/unpublished-draft-project/",
  );
  expect(enDraftRes.status()).toBe(404);
  expect(plDraftRes.status()).toBe(404);
});

test("switches between EN and PL project detail slugs, renders Mermaid and localized repository descriptions, and validates SEO tags", async ({
  page,
}) => {
  await page.goto("/projects/localized-case-study/");
  const main = page.getByRole("main");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${siteOrigin}/projects/localized-case-study/`,
  );
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", `${siteOrigin}/projects/localized-case-study/`);
  await expect(
    page.locator('link[rel="alternate"][hreflang="pl"]'),
  ).toHaveAttribute("href", `${siteOrigin}/pl/projects/zlokalizowane-studium/`);
  await expect(
    page.locator('link[rel="alternate"][hreflang="x-default"]'),
  ).toHaveAttribute("href", `${siteOrigin}/projects/localized-case-study/`);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "en_GB",
  );
  await expect(main).toContainText("English problem statement.");
  await expect(main).toContainText("English architecture description.");

  // Mermaid architecture diagram renders inside project detail page.
  const enDiagram = main.locator("pre.mermaid");
  await enDiagram.scrollIntoViewIfNeeded();
  await expect(enDiagram.locator("svg")).toBeVisible();

  // Open repository modal and confirm English repository descriptions.
  await page.getByRole("button", { name: "View on GitHub" }).click();
  const enDialog = page.getByRole("dialog", { name: "GitHub Repositories" });
  await expect(enDialog).toBeVisible();
  await expect(enDialog.getByText("Spring Boot · Core API")).toBeVisible();
  await expect(enDialog.getByText("React 19 · Web client")).toBeVisible();
  await enDialog.getByRole("button", { name: "Close" }).click();

  // Language switcher maps directly to the corresponding Polish project slug.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .getByRole("link", { name: "PL", exact: true })
    .filter({ visible: true })
    .first()
    .click();

  await expect(page).toHaveURL("/pl/projects/zlokalizowane-studium/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${siteOrigin}/pl/projects/zlokalizowane-studium/`,
  );
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", `${siteOrigin}/projects/localized-case-study/`);
  await expect(
    page.locator('link[rel="alternate"][hreflang="pl"]'),
  ).toHaveAttribute("href", `${siteOrigin}/pl/projects/zlokalizowane-studium/`);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
    "content",
    "pl_PL",
  );
  await expect(main).toContainText("Polski opis problemu.");
  await expect(main).toContainText("Polski opis architektury systemu.");

  const plDiagram = main.locator("pre.mermaid");
  await plDiagram.scrollIntoViewIfNeeded();
  await expect(plDiagram.locator("svg")).toBeVisible();

  // Localized Polish repository descriptions inside the picker modal.
  await page.getByRole("button", { name: "Zobacz na GitHub" }).click();
  const plDialog = page.getByRole("dialog", { name: "Repozytoria GitHub" });
  await expect(plDialog).toBeVisible();
  await expect(plDialog.getByText("Spring Boot · Rdzeń API")).toBeVisible();
  await expect(plDialog.getByText("React 19 · Klient webowy")).toBeVisible();
  await plDialog.getByRole("button", { name: "Zamknij" }).click();

  // Switch back to EN maintains the corresponding project.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .getByRole("link", { name: "EN", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL("/projects/localized-case-study/");
});

test("maintains ServicePulse fallback route and SEO tags across language switch", async ({
  page,
}) => {
  await page.goto("/pl/projects/servicepulse/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${siteOrigin}/pl/projects/servicepulse/`,
  );
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", `${siteOrigin}/projects/servicepulse/`);
  await expect(
    page.locator('link[rel="alternate"][hreflang="pl"]'),
  ).toHaveAttribute("href", `${siteOrigin}/pl/projects/servicepulse/`);

  await page
    .getByRole("link", { name: "EN", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL("/projects/servicepulse/");
});

test("renders EN and PL blog listings with published English fallback, no duplicates, and no draft exposure", async ({
  page,
}) => {
  await page.goto("/blog/");
  await expect(page.locator("main article.card")).toHaveCount(2);
  await expect(page.getByRole("main")).toContainText("Deployment notes");
  await expect(page.getByRole("main")).toContainText("Empty post");
  await expect(page.getByRole("main")).not.toContainText(
    "Unpublished Draft Post",
  );

  await page.goto("/pl/blog/");
  await expect(page.locator("main article.card")).toHaveCount(2);
  await expect(page.getByRole("main")).toContainText("Notatki wdrożeniowe");
  // Published English article falls back cleanly when Polish localization is missing.
  await expect(page.getByRole("main")).toContainText("Empty post");
  await expect(page.getByRole("main")).not.toContainText("Deployment notes");
  await expect(page.getByRole("main")).not.toContainText(
    /Unpublished Draft Post|Nieopublikowany Szkic Wpisu/,
  );

  // Language switcher maintains fallback blog article route.
  await page.goto("/pl/blog/empty-post/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${siteOrigin}/pl/blog/empty-post/`,
  );
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", `${siteOrigin}/blog/empty-post/`);
  await page
    .getByRole("link", { name: "EN", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page).toHaveURL("/blog/empty-post/");

  // Unpublished draft blog routes must return 404.
  const enDraftRes = await page.request.get("/blog/unpublished-draft-post/");
  const plDraftRes = await page.request.get("/pl/blog/unpublished-draft-post/");
  expect(enDraftRes.status()).toBe(404);
  expect(plDraftRes.status()).toBe(404);
});

test("includes localized routes and excludes drafts in generated sitemap", async ({
  page,
}) => {
  const indexRes = await page.request.get("/sitemap-index.xml");
  expect(indexRes.status()).toBe(200);
  const sitemapRes = await page.request.get("/sitemap-0.xml");
  expect(sitemapRes.status()).toBe(200);
  const xml = await sitemapRes.text();

  expect(xml).toContain(`${siteOrigin}/projects/localized-case-study/`);
  expect(xml).toContain(`${siteOrigin}/pl/projects/zlokalizowane-studium/`);
  expect(xml).toContain(`${siteOrigin}/blog/deployment-notes/`);
  expect(xml).toContain(`${siteOrigin}/pl/blog/notatki-wdrozeniowe/`);
  expect(xml).not.toContain("unpublished-draft-project");
  expect(xml).not.toContain("unpublished-draft-post");
});

test.describe("Polish mobile layout", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test("renders localized project detail and repository picker without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/pl/projects/zlokalizowane-studium/");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.getByRole("button", { name: "Zobacz na GitHub" }).tap();
    const dialog = page.getByRole("dialog", { name: "Repozytoria GitHub" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Spring Boot · Rdzeń API")).toBeVisible();
  });
});
