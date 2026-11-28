import { expect, test, type Page } from "@playwright/test";

const tracker = "https://umami-production-59f2.up.railway.app";
const fixtureRepositories = "https://github.com/portfolio-fixture";
const orderedNames = [
  "Backend",
  "Frontend application with a long repository name",
  "Infrastructure",
];

function card(page: Page, title: string) {
  return page.locator("article.project-strip-card").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });
}

async function ready(page: Page) {
  await expect(page.locator("#site-preloader")).toHaveCount(0);
}

test.beforeEach(async ({ context }) => {
  await context.route(`${tracker}/**`, (route) => route.abort());
  await context.route(`${fixtureRepositories}/**`, (route) =>
    route.fulfill({ body: "Fixture repository" }),
  );
});

for (const { prefix, mobile, title, description, linkLabel } of [
  {
    prefix: "",
    mobile: false,
    title: "GitHub Repositories",
    description: "Explore the project's source code.",
    linkLabel: "View on GitHub",
  },
  {
    prefix: "/pl",
    mobile: true,
    title: "Repozytoria GitHub",
    description: "Zobacz kod źródłowy projektu.",
    linkLabel: "Zobacz na GitHub",
  },
]) {
  test.describe(mobile ? "Polish mobile" : "English desktop", () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });

    for (const { path, detail } of [
      { path: "/", detail: false },
      { path: "/projects/", detail: false },
      { path: "/projects/repository-showcase/", detail: true },
    ]) {
      test(`selects a repository from ${path}`, async ({ page }) => {
        if (mobile) {
          await page.addInitScript(() =>
            localStorage.setItem("portfolio-theme", "portfolio-light"),
          );
        }
        await page.goto(prefix + path);
        await ready(page);
        const trigger = detail
          ? page.getByRole("button", { name: linkLabel })
          : card(page, "Repository showcase").getByRole("button", {
              name: "GitHub",
            });
        const dialog = page.getByRole("dialog", { name: title });
        if (mobile) await trigger.tap();
        else await trigger.click();

        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAccessibleDescription(description);
        await expect(dialog.locator("[data-repository-name]")).toHaveText(
          orderedNames,
        );
        await expect(dialog.getByRole("link")).toHaveCount(3);
        await expect(
          dialog.getByText("Spring Boot · Domain logic"),
        ).toBeVisible();
        await expect(
          dialog
            .getByRole("link", { name: /^Frontend/ })
            .locator("[data-repository-description]"),
        ).toBeHidden();
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          mobile ? "portfolio-light" : "portfolio-dark",
        );

        const rows = await dialog.getByRole("link").evaluateAll((links) =>
          links.map((link) => {
            const { top, bottom, left, right } = link.getBoundingClientRect();
            return { top, bottom, left, right, viewport: window.innerWidth };
          }),
        );
        expect(
          rows.every(
            (row, index) =>
              row.left >= 0 &&
              row.right <= row.viewport &&
              (index === 0 || row.top >= rows[index - 1].bottom),
          ),
        ).toBe(true);

        const frontend = dialog.getByRole("link", { name: /^Frontend/ });
        await expect(frontend).toHaveAttribute("rel", "noopener noreferrer");
        const opened = page.waitForEvent("popup");
        if (mobile) await frontend.tap();
        else await frontend.click();
        const popup = await opened;
        await expect(popup).toHaveURL(`${fixtureRepositories}/frontend`);
        await popup.close();
        await dialog
          .getByRole("button", { name: mobile ? "Zamknij" : "Close" })
          .click();
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      });
    }
  });
}

test("opens a single component repository directly and hides invalid or absent actions", async ({
  page,
}) => {
  await page.goto("/projects/");
  const single = card(page, "Single repository project").getByRole("link", {
    name: "GitHub",
  });
  const firstPopup = page.waitForEvent("popup");
  await single.click();
  await expect(await firstPopup).toHaveURL(
    `${fixtureRepositories}/application`,
  );
  const empty = card(page, "Example project");
  await expect(empty.getByRole("link", { name: "GitHub" })).toHaveCount(0);
  await expect(empty.getByRole("button", { name: "GitHub" })).toHaveCount(0);

  await page.goto("/pl/projects/single-repository-project/");
  const secondPopup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Zobacz na GitHub" }).click();
  await expect(await secondPopup).toHaveURL(
    `${fixtureRepositories}/application`,
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/projects/example-project/");
  await expect(
    page.getByRole("main").getByRole("link", { name: /GitHub/ }),
  ).toHaveCount(0);
});

test("shares modal focus and cursor behavior and tracks opens separately from outbound visits", async ({
  page,
}) => {
  await page.route(`${tracker}/script.js`, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.umami = {
        track(name, data) {
          const calls = JSON.parse(sessionStorage.getItem("repository-events") || "[]");
          sessionStorage.setItem("repository-events", JSON.stringify([...calls, [name, data]]));
          return fetch("${tracker}/api/send", { method: "POST", keepalive: true });
        }
      };`,
    }),
  );
  await page.goto("/projects/repository-showcase/");
  await page.waitForFunction(() => Boolean(window.umami));
  const trigger = page.getByRole("button", { name: "View on GitHub" });
  const dialog = page.getByRole("dialog", { name: "GitHub Repositories" });
  const close = dialog.getByRole("button", { name: "Close" });
  const last = dialog.getByRole("link", { name: /^Infrastructure/ });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(close).toBeFocused();
  await expect(page.locator(".site-frame")).toHaveAttribute("inert", "");
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator(".site-frame")).not.toHaveAttribute("inert", "");

  await trigger.click();
  const backend = dialog.getByRole("link", { name: /^Backend/ });
  await backend.hover();
  const cursor = page.locator(".cursor");
  await expect(cursor).toHaveCSS("visibility", "visible");
  await expect(cursor).toHaveCSS("pointer-events", "none");
  await expect(cursor).toHaveClass(/\bhover\b/);

  const opened = page.waitForEvent("popup");
  await backend.click();
  const popup = await opened;
  await expect(popup).toHaveURL(`${fixtureRepositories}/backend`);
  await popup.close();
  expect(
    await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("repository-events") ?? "[]"),
    ),
  ).toEqual([
    ["github-repositories-open", { project: "repository-showcase" }],
    ["github-repositories-open", { project: "repository-showcase" }],
    ["github-click", { project: "repository-showcase", repository: "Backend" }],
  ]);

  await dialog
    .locator("[data-dialog-close]")
    .first()
    .click({ position: { x: 5, y: 5 } });
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
