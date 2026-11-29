import { chromium, expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    testPointerMoves: number;
  }
}

const point = { x: 120, y: 420 };

async function navigate(page: Page, path: string) {
  await page.evaluate((href) => {
    const link = document.createElement("a");
    link.href = href;
    document.body.append(link);
    link.click();
    link.remove();
  }, path);
  await expect(page).toHaveURL(path);
}

test.beforeEach(async ({ page }) => {
  await page.route("**/umami-production-59f2.up.railway.app/**", (route) =>
    route.abort(),
  );
});

async function inspectCursor(
  page: Page,
  state: "default" | "hover" | "native",
) {
  const cursor = page.locator(".cursor");
  await page.waitForFunction(() => window.__portfolioCursorReady);
  const target = page.locator("#cursor-test-target");
  await expect(target).toHaveAttribute(
    "data-route",
    new URL(page.url()).pathname,
  );
  await expect(cursor).toHaveCSS("pointer-events", "none");
  await expect(cursor).toHaveCSS(
    "transform",
    `matrix(1, 0, 0, 1, ${point.x}, ${point.y})`,
  );
  if (state === "hover") await expect(cursor).toHaveClass(/\bhover\b/);
  else await expect(cursor).not.toHaveClass(/\bhover\b/);
  await expect
    .poll(() =>
      page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, point),
    )
    .toBe("cursor-test-target");
  const custom = state !== "native";
  await expect(cursor).toHaveCSS("visibility", custom ? "visible" : "hidden");
  if (custom) {
    await expect(cursor).toHaveCSS("opacity", "1");
    await expect(target).toHaveCSS("cursor", "none");
  } else {
    await expect(target).not.toHaveCSS("cursor", "none");
  }
}

test("re-evaluates the stationary hotspot across mouse, keyboard, programmatic, Back and Forward navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(({ x, y }) => {
    window.testPointerMoves = 0;
    window.addEventListener("pointermove", () => window.testPointerMoves++);
    const placeTarget = () => {
      const path = location.pathname;
      const target = document.createElement(
        path === "/"
          ? "a"
          : path === "/blog/"
            ? "button"
            : path === "/pl/"
              ? "select"
              : "div",
      );
      target.id = "cursor-test-target";
      target.dataset.route = path;
      if (target instanceof HTMLAnchorElement) target.href = "/projects/";
      if (target instanceof HTMLSelectElement)
        target.append(new Option("Native cursor"));
      else target.textContent = "Cursor test target";
      target.style.cssText = `position:fixed;z-index:999999;top:${y - 15}px;left:${x - 15}px;width:160px;height:40px;`;
      document.body.append(target);
    };
    document.addEventListener("DOMContentLoaded", placeTarget);
    document.addEventListener("astro:after-swap", placeTarget);
  }, point);

  await page.goto("/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  await page.waitForFunction(() => window.__portfolioCursorReady);
  await page.mouse.move(point.x, point.y);
  await inspectCursor(page, "hover");
  const hoverFill = await page
    .locator(".cursor-path")
    .evaluate((node) => getComputedStyle(node).fill);
  const documentStart = await page.evaluate(() => {
    window.testPointerMoves = 0;
    return performance.timeOrigin;
  });

  await page.mouse.down();
  await page.mouse.up();
  await expect(page).toHaveURL("/projects/");
  await inspectCursor(page, "default");
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);
  await expect(page.locator(".cursor-path")).not.toHaveCSS("fill", hoverFill);

  await navigate(page, "/blog/");
  await inspectCursor(page, "hover");
  await expect(page.locator(".cursor-path")).toHaveCSS("fill", hoverFill);
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL("/projects/");
  await inspectCursor(page, "default");
  await page.goForward();
  await expect(page).toHaveURL("/blog/");
  await inspectCursor(page, "hover");

  await navigate(page, "/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  await inspectCursor(page, "hover");
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL("/blog/");
  await inspectCursor(page, "hover");

  // A keyboard action changes the document while the mouse stays over the button.
  await page
    .getByRole("link", { name: "PL", exact: true })
    .filter({ visible: true })
    .first()
    .focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/pl/blog/");
  await inspectCursor(page, "default");

  await page.goBack();
  await inspectCursor(page, "hover");
  await navigate(page, "/pl/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  await inspectCursor(page, "native");
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);

  await navigate(page, "/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);
  await inspectCursor(page, "hover");
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentStart);
  expect(errors).toEqual([]);
});

test("native document loads keep a single system cursor until the browser knows hover", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.testPointerMoves = 0;
    window.addEventListener("pointermove", () => window.testPointerMoves++);
  });
  await page.goto("/projects/");
  await page.waitForFunction(() => window.__portfolioCursorReady);
  await page.mouse.move(point.x, point.y);
  await expect(page.locator(".cursor")).toHaveCSS("visibility", "visible");
  await page.evaluate(() => location.assign("/blog/"));
  await expect(page).toHaveURL("/blog/");
  await page.waitForFunction(() => window.__portfolioCursorReady);
  const cursor = page.locator(".cursor");
  await expect(cursor).toHaveCSS(
    "transform",
    `matrix(1, 0, 0, 1, ${point.x}, ${point.y})`,
  );
  await expect(cursor).toHaveCSS("visibility", "hidden");
  await expect(page.locator("html")).not.toHaveClass(/has-custom-cursor/);
  expect(await page.evaluate(() => window.testPointerMoves)).toBe(0);
});

test("resolves asynchronous interactive content and removed targets under the stationary pointer", async ({
  page,
}) => {
  await page.goto("/projects/servicepulse/");
  await page.waitForFunction(() => window.__portfolioCursorReady);
  await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
  await page.evaluate(({ x, y }) => {
    const target = document.createElement("div");
    target.id = "cursor-test-target";
    target.dataset.route = location.pathname;
    target.style.cssText = `position:fixed;z-index:999999;top:${y - 15}px;left:${x - 15}px;width:160px;height:40px;`;
    document.body.append(target);
  }, point);
  await page.mouse.move(point.x, point.y);
  await inspectCursor(page, "default");

  await page.evaluate(() => {
    const wrapper = document.getElementById("cursor-test-target")!;
    const link = document.createElement("a");
    link.href = "/blog/";
    link.style.position = "absolute";
    link.style.inset = "0";
    wrapper.replaceChildren(link);
  });
  await expect(page.locator(".cursor")).toHaveClass(/\bhover\b/);

  await page.evaluate(() => {
    document.querySelector<HTMLElement>(
      "#cursor-test-target a",
    )!.style.pointerEvents = "none";
  });
  await inspectCursor(page, "default");

  await page.evaluate(() => {
    const select = document.createElement("select");
    select.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    select.append(new Option("Keep the native pointer"));
    document.getElementById("cursor-test-target")!.replaceChildren(select);
  });
  await expect(page.locator(".cursor")).toHaveCSS("visibility", "hidden");
  await expect(page.locator("html")).not.toHaveClass(/has-custom-cursor/);

  await page.evaluate(() =>
    document.getElementById("cursor-test-target")!.replaceChildren(),
  );
  await inspectCursor(page, "default");
  await page.mouse.move(-1, -1);
  await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
});

test("uses the native cursor with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/");
  await page.waitForFunction(() => window.__portfolioCursorReady);
  await page.mouse.move(point.x, point.y);
  await expect(page.locator(".cursor")).toHaveCSS("opacity", "0");
  await expect(page.locator("html")).not.toHaveClass(/has-custom-cursor/);
});

test("restored Chromium history entries use the outgoing page’s latest pointer", async ({
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== "chromium", "Uses Chromium back-forward cache");
  const browser = await chromium.launch({
    channel: "chromium",
    ignoreDefaultArgs: ["--disable-back-forward-cache"],
  });
  try {
    const context = await browser.newContext({ baseURL });
    await context.route("**/umami-production-59f2.up.railway.app/**", (route) =>
      route.abort(),
    );
    const page = await context.newPage();

    await page.addInitScript(() => {
      window.addEventListener("pageshow", (event) => {
        document.documentElement.dataset.cached = String(event.persisted);
      });
      document.addEventListener("DOMContentLoaded", () => {
        const target = document.createElement(
          location.pathname === "/projects/" ? "button" : "div",
        );
        target.style.cssText =
          "position:fixed;left:325px;top:405px;width:80px;height:35px;z-index:999999";
        target.textContent = "History target";
        document.body.append(target);
      });
    });

    await page.goto("/projects/");
    await page.waitForFunction(() => window.__portfolioCursorReady);
    await page.mouse.move(120, 420);
    await expect(page.locator(".cursor")).toHaveCSS("visibility", "visible");

    await page.evaluate(() => location.assign("/blog/"));
    await expect(page).toHaveURL("/blog/");
    await page.waitForFunction(() => window.__portfolioCursorReady);
    await page.mouse.move(340, 420);
    await expect(page.locator(".cursor")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 340, 420)",
    );

    await page.evaluate(() => history.back());
    await page.waitForURL("/projects/", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-cached", "true");
    await expect(page.locator(".cursor")).toHaveClass(/\bhover\b/);
    await expect(page.locator(".cursor")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 340, 420)",
    );

    await page.evaluate(() => history.forward());
    await page.waitForURL("/blog/", { waitUntil: "commit" });
    await expect(page.locator("html")).toHaveAttribute("data-cached", "true");
    await expect(page.locator(".cursor")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 340, 420)",
    );
    await expect(page.locator(".cursor")).not.toHaveClass(/\bhover\b/);
  } finally {
    await browser.close();
  }
});
