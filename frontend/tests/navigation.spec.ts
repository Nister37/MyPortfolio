import { expect, test, type Page } from "@playwright/test";

const tracker = "https://umami-production-59f2.up.railway.app";
const repository = "https://github.com/Nister37/ServicePulse";

async function openPage(page: Page, pathname: string) {
  await page.goto(pathname);
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  // Home hydrates the carousel only after it scrolls into the viewport.
  const track = page.locator(".project-strip__track");
  await track.scrollIntoViewIfNeeded();
  await expect(
    page.locator("astro-island[ssr]").filter({ has: track }),
  ).toHaveCount(0);
}

function cardOn(page: Page) {
  return page.locator("article.project-strip-card").filter({
    has: page.getByRole("heading", { name: "ServicePulse", exact: true }),
  });
}

test.beforeEach(async ({ page }) => {
  await page.route(`${tracker}/**`, (route) => route.abort());
});

for (const { mode, mobile } of [
  { mode: "desktop mouse", mobile: false },
  { mode: "mobile touch", mobile: true },
]) {
  test.describe(mode, () => {
    test.use({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });

    for (const prefix of ["", "/pl"]) {
      for (const source of ["/", "/projects/"]) {
        test(`${prefix}${source} opens the case study and repository`, async ({
          page,
          context,
        }) => {
          await context.route(repository, (route) =>
            route.fulfill({ body: "Repository destination" }),
          );
          const path = `${prefix}${source}`;
          const card = cardOn(page);
          const caseStudy = card.getByRole("link", {
            name: prefix ? "Studium przypadku" : "Case study",
          });
          const github = card.getByRole("link", { name: "GitHub" });

          await openPage(page, path);
          await expect(
            card.getByRole("heading", {
              name: "ServicePulse",
              level: source === "/projects/" ? 2 : 3,
            }),
          ).toBeVisible();
          if (mobile) await caseStudy.tap();
          else await caseStudy.click();
          await expect(page).toHaveURL(`${prefix}/projects/servicepulse/`);
          await expect(
            page.getByRole("heading", {
              level: 1,
              name: "ServicePulse",
              exact: true,
            }),
          ).toBeVisible();

          await openPage(page, path);
          const popupOpened = page.waitForEvent("popup");
          if (mobile) await github.tap();
          else await github.click();
          const popup = await popupOpened;
          await expect(popup).toHaveURL(repository);
          await popup.close();

          if (mobile) {
            await expect(page.locator("html")).not.toHaveClass(
              /has-custom-cursor/,
            );
            await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            ).toBe(true);
          }
        });
      }
    }
  });
}

test("Tab and Enter activate both links and the carousel can start a drag on a link", async ({
  page,
  context,
}) => {
  await context.route(repository, (route) =>
    route.fulfill({ body: "Repository destination" }),
  );
  await openPage(page, "/projects/");
  const card = cardOn(page);
  const caseStudy = card.getByRole("link", { name: "Case study" });
  const github = card.getByRole("link", { name: "GitHub" });
  const track = page.locator(".project-strip__track");

  await caseStudy.scrollIntoViewIfNeeded();
  const box = await caseStudy.boundingBox();
  expect(box).toBeTruthy();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 32, y, { steps: 4 });
  await expect(track).toHaveClass(/is-dragging/);
  await page.mouse.up();
  await expect(track).not.toHaveClass(/is-dragging/);
  await expect(page).toHaveURL("/projects/");

  await track.focus();
  await page.keyboard.press("Tab");
  await expect(caseStudy).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(github).toBeFocused();
  const popupOpened = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  const popup = await popupOpened;
  await expect(popup).toHaveURL(repository);
  await popup.close();

  await page.keyboard.press("Shift+Tab");
  await expect(caseStudy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/projects/servicepulse/");
});

test("carousel drag scrolls and the next link activation works", async ({
  page,
}) => {
  await page.setViewportSize({ width: 540, height: 900 });
  await openPage(page, "/projects/");
  const track = page.locator(".project-strip__track");
  await track.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => track.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(() => track.evaluate((el) => el.scrollLeft))
    .toBeLessThan(2);

  const box = (await track.boundingBox())!;
  const y = box.y + 70;
  await page.mouse.move(box.x + 340, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 70, y, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(() => track.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await cardOn(page).getByRole("link", { name: "Case study" }).click();
  await expect(page).toHaveURL("/projects/servicepulse/");
});

test("missing or unsafe optional project URLs leave just the case study link", async ({
  page,
}) => {
  await openPage(page, "/projects/");
  const card = page.locator("article.project-strip-card").filter({
    has: page.getByRole("heading", { name: "Example project" }),
  });
  await expect(card.getByRole("link")).toHaveCount(1);
  await card.getByRole("link", { name: "Case study" }).click();
  await expect(page).toHaveURL("/projects/example-project/");
  await expect(
    page.getByRole("link", { name: /github|live demo/i }),
  ).toHaveCount(0);
});

for (const failure of ["blocked request", "throw", "pending"]) {
  test(`analytics ${failure} leaves navigation native and dispatches each event once`, async ({
    page,
    context,
  }) => {
    await context.route(repository, (route) =>
      route.fulfill({ body: "Repository destination" }),
    );
    await page.route(`${tracker}/script.js`, (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `window.umami = {
          track(name, data) {
            const calls = JSON.parse(sessionStorage.getItem("events") || "[]");
            sessionStorage.setItem("events", JSON.stringify([...calls, [name, data]]));
            ${
              failure === "throw"
                ? 'throw new Error("tracker failed")'
                : failure === "pending"
                  ? "return new Promise(() => {})"
                  : `return fetch("${tracker}/api/send", { method: "POST", keepalive: true });`
            }
          }
        };`,
      }),
    );
    await openPage(page, "/projects/");
    await page.waitForFunction(() => Boolean(window.umami));
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url() === `${tracker}/api/send`) requests.push(request.url());
    });
    const popupOpened = page.waitForEvent("popup");
    await cardOn(page).getByRole("link", { name: "GitHub" }).click();
    const popup = await popupOpened;
    await expect(popup).toHaveURL(repository);
    await popup.close();
    await cardOn(page).getByRole("link", { name: "Case study" }).click();
    await expect(page).toHaveURL("/projects/servicepulse/");
    const calls: unknown = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("events") ?? "[]"),
    );
    expect(calls).toEqual([
      ["github-click", { project: "servicepulse", repository: "ServicePulse" }],
      ["project-case-study", { project: "servicepulse" }],
    ]);
    if (failure === "blocked request") expect(requests).toHaveLength(2);
  });
}

test("mobile navigation restores keyboard focus on Escape and follows a touch selection", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await context.route(`${tracker}/**`, (route) => route.abort());
    const page = await context.newPage();
    await page.goto("/projects/");
    const toggle = page.locator("#island-mobile-toggle");
    const menu = page.locator("#island-mobile-menu");
    const blog = menu.getByRole("link", { name: "Blog", exact: true });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();

    await toggle.tap();
    await blog.tap();
    await expect(page).toHaveURL((url) => /^\/blog\/?$/.test(url.pathname));
    await page.getByRole("link", { name: "PL", exact: true }).tap();
    await expect(page).toHaveURL("/pl/blog/");
  } finally {
    await context.close();
  }
});

test("CV dialog contains keyboard focus and returns it to the trigger", async ({
  page,
}) => {
  await page.goto("/projects/");
  const trigger = page.locator("[data-cv-trigger]:visible");
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button");
  const last = dialog.getByRole("link").last();

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("reduced-motion technology badges scroll by keyboard without duplicating the list", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPage(page, "/projects/");
  const card = cardOn(page);
  const technologies = card.getByRole("region", { name: "Technologies" });
  await expect(technologies).toHaveAttribute("tabindex", "0");
  await expect(technologies.locator("ul")).toHaveCount(1);

  await page.locator(".project-strip__track").focus();
  await page.keyboard.press("Tab");
  await expect(technologies).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => technologies.evaluate((node) => node.scrollLeft))
    .toBeGreaterThan(0);
  await page.keyboard.press("Tab");
  await expect(card.getByRole("link", { name: "Case study" })).toBeFocused();
});
