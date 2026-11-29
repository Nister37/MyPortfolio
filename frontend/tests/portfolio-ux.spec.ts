import { expect, test, type Locator, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/umami-production-59f2.up.railway.app/**", (route) =>
    route.abort(),
  );
});

async function open(page: Page, route: string) {
  await page.goto(route);
  await expect(page.locator("#site-preloader")).toHaveCount(0);
}

function filters(page: Page, polish = false) {
  return page.getByRole("group", {
    name: polish
      ? "Filtruj projekty według kategorii"
      : "Filter projects by category",
  });
}

type GridFrame = { x: number; y: number; height: number };

async function measureGrid(trigger: Locator, card: Locator) {
  await trigger.scrollIntoViewIfNeeded();
  const element = (await card.elementHandle())!;
  const capture = await trigger.evaluateHandle((button, card) => {
    const wrapper = card.closest(".project-filter-results")!;
    const sample = (): GridFrame => {
      const { x, y } = card.getBoundingClientRect();
      return {
        x,
        y: y + window.scrollY,
        height: wrapper.getBoundingClientRect().height,
      };
    };
    const initial = sample();
    const frames: GridFrame[] = [];
    const result = new Promise<GridFrame[]>((resolve) => {
      button.addEventListener(
        "click",
        () => {
          const started = performance.now();
          function next(now: number) {
            frames.push(sample());
            if (now - started < 750) requestAnimationFrame(next);
            else resolve(frames);
          }
          requestAnimationFrame(next);
        },
        { once: true },
      );
    });
    return { initial, result };
  }, element);

  try {
    await trigger.click();
    return await capture.evaluate(async ({ initial, result }) => [
      initial,
      ...(await result),
    ]);
  } finally {
    await capture.dispose();
    await element.dispose();
  }
}

test("moves retained cards horizontally and vertically while filters and Reset keep their state", async ({
  page,
}) => {
  await open(page, "/projects/");
  const group = filters(page);
  const backend = group.getByRole("button", { name: "Backend", exact: true });
  const platform = group.getByRole("button", { name: "Platform", exact: true });
  const reset = group.getByRole("button", { name: "Reset", exact: true });
  await expect(reset).toBeHidden();
  await expect(group.getByRole("button", { name: "All projects" })).toHaveCount(
    0,
  );

  const card = page.locator('[data-project-card="single-repository-project"]');
  await card.evaluate((element) =>
    element.setAttribute("data-qa-original", ""),
  );
  const frames = await measureGrid(platform, card);
  await expect(reset).toBeVisible();
  const first = frames[0];
  const last = frames.at(-1)!;
  expect(Math.abs(first.x - last.x)).toBeGreaterThan(80);
  expect(first.y - last.y).toBeGreaterThan(100);
  expect(first.height - last.height).toBeGreaterThan(100);
  expect(
    frames.some(
      ({ x, y }) =>
        x > Math.min(first.x, last.x) + 5 &&
        x < Math.max(first.x, last.x) - 5 &&
        y > last.y + 5 &&
        y < first.y - 5,
    ),
  ).toBe(true);
  expect(
    frames.some(
      ({ height }) => height > last.height + 5 && height < first.height - 5,
    ),
  ).toBe(true);
  await expect(card).toHaveAttribute("data-qa-original", "");

  await backend.click();
  await expect(backend).toHaveAttribute("aria-pressed", "true");
  await expect(platform).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".project-strip-card h2")).toHaveText([
    "ServicePulse",
    "Repository showcase",
    "Single repository project",
    "Localized Case Study",
  ]);
  await expect(card).toHaveAttribute("data-qa-original", "");

  await backend.click();
  await platform.click();
  await backend.click();
  await expect(backend).toHaveAttribute("aria-pressed", "true");
  await expect(platform).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".project-strip-card h2")).toHaveText([
    "ServicePulse",
    "Localized Case Study",
  ]);

  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(backend).toBeFocused();
  await expect(reset).toBeHidden();
  await expect(group.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator(".project-strip-card h2").first()).toHaveText(
    "ServicePulse",
  );
});

test("marks the configured project in progress at the top-right of the card", async ({
  page,
}) => {
  await open(page, "/projects/");
  const card = page.locator('[data-project-card="repository-showcase"]');
  const badge = card.locator("[data-project-development-status]");
  await expect(badge).toHaveText("In Progress");
  await expect(page.locator("[data-project-development-status]")).toHaveCount(
    1,
  );
  for (const slug of [
    "example-project",
    "single-repository-project",
    "servicepulse",
  ]) {
    await expect(
      page.locator(
        `[data-project-card="${slug}"] [data-project-development-status]`,
      ),
    ).toHaveCount(0);
  }
  const media = (await card
    .locator(".project-strip-card__media")
    .boundingBox())!;
  const chip = (await badge.boundingBox())!;
  expect(media.x + media.width - chip.x - chip.width).toBeLessThan(20);
  expect(chip.y - media.y).toBeLessThan(20);
});

test("shows one localized project type on cards and keeps case study technology badges unique", async ({
  page,
}) => {
  for (const [prefix, types] of [
    ["", ["Personal project", "Academic project", "Hackathon project"]],
    ["/pl", ["Projekt własny", "Projekt akademicki", "Projekt hackathonowy"]],
  ] as const) {
    await open(page, `${prefix}/projects/`);
    for (const [index, slug] of [
      "servicepulse",
      "example-project",
      "repository-showcase",
    ].entries()) {
      const card = page.locator(`[data-project-card="${slug}"]`);
      await expect(card.locator("[data-project-type]")).toHaveText(
        types[index],
      );
      await expect(card.getByText("Backend", { exact: true })).toHaveCount(0);
    }

    await open(page, `${prefix}/projects/servicepulse/`);
    const main = page.getByRole("main");
    await expect(main.locator("[data-project-type]")).toHaveText(types[0]);
    await expect(
      main.locator(".badge").filter({ hasText: /^Spring Boot$/ }),
    ).toHaveCount(1);
    await expect(
      main.locator(".badge").filter({ hasText: /^Backend$/ }),
    ).toHaveCount(0);
  }
});

test("reserves Reset's full wrapped row before the reveal on a narrow viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await open(page, "/pl/projects/");
  await page.evaluate(() => document.fonts.ready);
  const group = filters(page, true);
  const reset = group.getByRole("button", {
    name: "Resetuj",
    exact: true,
    includeHidden: true,
  });
  const width = await group.evaluate((element) => {
    const buttons = [...element.querySelectorAll("button[aria-pressed]")];
    const gap = Number.parseFloat(getComputedStyle(element).columnGap);
    const reset = element.querySelector("button:disabled:last-child")!;
    const categoriesWidth = buttons.reduce(
      (total, button) => total + button.getBoundingClientRect().width,
      0,
    );
    return Math.ceil(
      innerWidth -
        element.clientWidth +
        categoriesWidth +
        buttons.length * gap +
        reset.getBoundingClientRect().width / 2,
    );
  });
  await page.setViewportSize({ width, height: 840 });
  const category = group.getByRole("button", { name: "Backend", exact: true });
  const finalCategory = group.locator("button[aria-pressed]").last();
  const resetTop = () =>
    reset.evaluate((node) => (node as HTMLButtonElement).offsetTop);
  const top = await resetTop();
  expect(top).toBeGreaterThan(
    await finalCategory.evaluate(
      (node) => (node as HTMLButtonElement).offsetTop,
    ),
  );
  await expect(reset).toBeHidden();
  const results = page.locator(".project-filter-results");
  const gridTop = () =>
    results.evaluate(
      (node) =>
        node.getBoundingClientRect().top -
        node.parentElement!.getBoundingClientRect().top,
    );
  const before = await gridTop();
  await category.click();
  await expect(reset).toHaveCSS("opacity", "1");
  expect(await resetTop()).toBe(top);
  expect(await gridTop()).toBeCloseTo(before, 1);
  await reset.click();
  await expect(reset).toBeHidden();
  expect(await gridTop()).toBeCloseTo(before, 1);
});

test("reconnects controls and retains the theme through an internal round trip", async ({
  page,
}) => {
  await open(page, "/projects/");
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  const theme = page
    .getByRole("button", { name: "Toggle colour theme" })
    .filter({ visible: true });
  await theme.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "portfolio-light",
  );
  const card = page.locator('[data-project-card="repository-showcase"]');
  await card.getByRole("link", { name: "Case study", exact: true }).click();
  await expect(page).toHaveURL("/projects/repository-showcase/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "portfolio-light",
  );
  await page.locator("button[data-project-repositories]").click();
  const repositories = page.getByRole("dialog", {
    name: "GitHub Repositories",
  });
  await expect(repositories).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(repositories).toBeHidden();
  await page
    .getByRole("link", { name: "Home", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  const java = page
    .locator("#skills")
    .getByRole("button", { name: "Java", exact: true });
  await page
    .locator("#skills summary")
    .filter({ hasText: /^Backend/ })
    .click();
  await java.click();
  await expect(java).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "portfolio-light",
  );
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(timeOrigin);
});

test("stops the technology marquee on hover and resumes without resetting position", async ({
  page,
}) => {
  await open(page, "/projects/");
  const wrapper = page.locator(
    '[data-project-card="servicepulse"] .tech-marquee-wrapper',
  );
  const track = wrapper.locator(".tech-marquee-track");
  await expect(track).toHaveClass(/is-sliding/);
  await wrapper.scrollIntoViewIfNeeded();
  const read = () =>
    track.evaluate((element) => {
      const animation = element
        .getAnimations()
        .find(
          (candidate) => candidate.effect?.getTiming().iterations === Infinity,
        )!;
      return {
        rate: animation.playbackRate,
        time: Number(animation.currentTime),
        x: new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
      };
    });
  const fullSpeed = await read();
  expect(fullSpeed.rate).toBe(1);
  await wrapper.hover();
  await expect.poll(async () => (await read()).rate).toBe(0);
  const stopped = await read();
  expect(stopped.time).toBeGreaterThan(fullSpeed.time);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  expect(await read()).toEqual(stopped);
  await page.mouse.move(10, 10);
  await expect.poll(async () => (await read()).rate).toBeCloseTo(1, 1);
  expect((await read()).time).toBeGreaterThan(stopped.time);
});

test("reverses panel and backdrop effects for Escape, the close action, and the backdrop", async ({
  page,
}) => {
  await open(page, "/projects/repository-showcase/");
  const trigger = page.locator("button[data-project-repositories]");
  const dialog = page.getByRole("dialog", { name: "GitHub Repositories" });
  for (const close of [
    async () => {
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    },
    () => dialog.locator("button[data-dialog-close]").click(),
    () =>
      dialog
        .locator(".site-dialog__backdrop")
        .click({ position: { x: 5, y: 5 } }),
  ]) {
    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".site-dialog__panel")).toHaveCSS(
      "opacity",
      "1",
    );
    const exit = dialog.evaluate((element) => {
      const panel = element.querySelector(".site-dialog__panel")!;
      const backdrop = element.querySelector(".site-dialog__backdrop")!;
      const openTransform = getComputedStyle(panel).transform;
      return new Promise<
        { opacity: number; backdrop: number; moved: boolean }[]
      >((resolve) => {
        const frames: { opacity: number; backdrop: number; moved: boolean }[] =
          [];
        const started = performance.now();
        function sample() {
          if (
            element.hasAttribute("hidden") ||
            performance.now() - started > 1500
          ) {
            resolve(frames);
            return;
          }
          frames.push({
            opacity: Number(getComputedStyle(panel).opacity),
            backdrop: Number(getComputedStyle(backdrop).opacity),
            moved: getComputedStyle(panel).transform !== openTransform,
          });
          requestAnimationFrame(sample);
        }
        sample();
      });
    });
    await close();
    await expect(dialog).toBeHidden();
    const frames = await exit;
    expect(
      frames.some(
        (frame) =>
          frame.opacity < 0.97 &&
          frame.opacity > 0 &&
          frame.backdrop < 0.97 &&
          frame.moved,
      ),
    ).toBe(true);
    await expect(trigger).toBeFocused();
  }
});

async function diagramOn(page: Page, route: string, expandLabel: string) {
  await open(page, route);
  const diagram = page.locator(".prose-portfolio pre.mermaid");
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram.locator("svg")).toBeVisible();
  const expand = page.getByRole("button", { name: expandLabel, exact: true });
  await expect(expand).toBeVisible();
  return {
    diagram,
    expand,
    viewer: page.locator("[data-mermaid-viewer]"),
  };
}

const measureSurface = (surface: Locator) =>
  surface.evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { scale: matrix.a, x: matrix.e, y: matrix.f };
  });

test("opens the original SVG fullscreen, zooms, pans, fits, and restores focus", async ({
  page,
}) => {
  const { diagram, expand, viewer } = await diagramOn(
    page,
    "/projects/localized-case-study/",
    "Expand diagram",
  );
  await diagram
    .locator("svg")
    .evaluate((element) => element.setAttribute("data-qa-original", ""));
  await expand.focus();
  await page.keyboard.press("Enter");
  await expect(viewer).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          !!document.fullscreenElement?.matches("[data-diagram-fullscreen]"),
      ),
    )
    .toBe(true);
  await expect(viewer.locator("svg[data-qa-original]")).toHaveCount(1);
  await expect(diagram.locator("svg")).toHaveCount(0);

  const surface = viewer.locator("[data-diagram-surface]");
  const fitted = await measureSurface(surface);
  await viewer.getByRole("button", { name: "Zoom in" }).click();
  expect((await measureSurface(surface)).scale).toBeGreaterThan(fitted.scale);
  await viewer.getByRole("button", { name: "Zoom out" }).click();
  expect((await measureSurface(surface)).scale).toBeCloseTo(fitted.scale, 3);
  const view = viewer.locator("[data-diagram-viewport]");
  const box = (await view.boundingBox())!;
  await page.mouse.move(box.x + 80, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + 135, box.y + 115, { steps: 5 });
  await page.mouse.up();
  expect((await measureSurface(surface)).x - fitted.x).toBeCloseTo(55, 0);
  await viewer.getByRole("button", { name: "Reset zoom" }).click();
  expect((await measureSurface(surface)).scale).toBeCloseTo(1, 3);
  await viewer.getByRole("button", { name: "Fit to screen" }).click();
  expect((await measureSurface(surface)).scale).toBeCloseTo(fitted.scale, 3);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(expand).toBeFocused();
  await expect(diagram.locator("svg[data-qa-original]")).toBeVisible();
});

test.describe("Polish touch and light theme", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test("uses localized controls, metadata, and a viewport dialog with touch panning", async ({
    page,
    context,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-theme", "portfolio-light");
      HTMLElement.prototype.requestFullscreen = () =>
        Promise.reject(new Error("Unavailable"));
    });
    await open(page, "/pl/projects/");
    const group = filters(page, true);
    const platform = group.getByRole("button", {
      name: "Platform",
      exact: true,
    });
    await platform.tap();
    await expect(platform).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-project-development-status]")).toHaveText(
      "W trakcie realizacji",
    );
    await group.getByRole("button", { name: "Resetuj", exact: true }).tap();
    await expect(
      group.getByRole("button", { name: "Resetuj", exact: true }),
    ).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);

    const { expand, viewer } = await diagramOn(
      page,
      "/pl/projects/zlokalizowane-studium/",
      "Powiększ diagram",
    );
    await expand.tap();
    await expect(viewer).toBeVisible();
    expect(await page.evaluate(() => document.fullscreenElement)).toBe(null);
    expect((await viewer.boundingBox())!.width).toBe(390);
    const surface = viewer.locator("[data-diagram-surface]");
    const box = (await viewer
      .locator("[data-diagram-viewport]")
      .boundingBox())!;
    const from = await measureSurface(surface);
    const client = await context.newCDPSession(page);
    const start = { x: box.x + 60, y: box.y + 60 };
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x + 75, y: start.y + 30 }],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    expect((await measureSurface(surface)).x).toBeGreaterThan(from.x + 30);
    await viewer.getByRole("button", { name: "Zamknij diagram" }).tap();
    await expect(viewer).toBeHidden();
    await expect(expand).toBeFocused();
  });
});

async function skillPanel(page: Page, toggle: Locator) {
  return page.locator("#" + (await toggle.getAttribute("aria-controls")));
}

test("opens one skill branch at a time with height, opacity, and chevron transitions", async ({
  page,
}) => {
  await open(page, "/#skills");
  const skills = page.locator("#skills");
  await expect(skills.locator("details[open]")).toHaveCount(0);
  await skills
    .locator("summary")
    .filter({ hasText: /^Backend/ })
    .press("Enter");
  const java = skills.getByRole("button", { name: "Java", exact: true });
  const python = skills.getByRole("button", { name: "Python", exact: true });
  const javaPanel = await skillPanel(page, java);
  const pythonPanel = await skillPanel(page, python);
  const nextRow = skills.getByRole("button", { name: "API", exact: true });
  const rowY = () =>
    nextRow.evaluate(
      (element) => element.getBoundingClientRect().top + window.scrollY,
    );
  await expect(javaPanel).toHaveCSS("height", "0px");
  await expect(javaPanel).toHaveCSS("opacity", "0");
  await expect(javaPanel).toHaveAttribute("inert");
  await expect(
    skills.getByRole("button", { name: "C++", exact: true }),
  ).toHaveCount(0);

  await java.scrollIntoViewIfNeeded();
  const before = await rowY();
  const expansion = javaPanel.evaluate(
    (element) =>
      new Promise<{ height: number; opacity: number }[]>((resolve) => {
        const frames: { height: number; opacity: number }[] = [];
        const start = performance.now();
        function sample(now: number) {
          frames.push({
            height: element.getBoundingClientRect().height,
            opacity: Number(getComputedStyle(element).opacity),
          });
          if (now - start < 550) requestAnimationFrame(sample);
          else resolve(frames);
        }
        requestAnimationFrame(sample);
      }),
  );
  await java.focus();
  await page.keyboard.press("Enter");
  const frames = await expansion;
  const finalHeight = frames.at(-1)!.height;
  expect(finalHeight).toBeGreaterThan(60);
  expect(
    frames.some(
      ({ height, opacity }) =>
        height > 5 && height < finalHeight - 5 && opacity > 0 && opacity < 0.97,
    ),
  ).toBe(true);
  expect(await rowY()).toBeGreaterThan(before + 60);
  await expect(java).toHaveAttribute("aria-expanded", "true");
  await expect(
    javaPanel.getByRole("img", { name: /^Spring Boot,/ }),
  ).toHaveAttribute("data-level", "4");
  await expect
    .poll(() =>
      java
        .locator("svg")
        .evaluate(
          (element) =>
            new DOMMatrixReadOnly(getComputedStyle(element).transform).b,
        ),
    )
    .toBeCloseTo(1, 3);

  await python.click();
  await expect(java).toHaveAttribute("aria-expanded", "false");
  await expect(python).toHaveAttribute("aria-expanded", "true");
  await expect(pythonPanel).toHaveCSS("opacity", "1");
  await expect(javaPanel).toHaveCSS("height", "0px");
  await expect(java.locator("svg")).toHaveCSS("transform", "none");

  await java.press("Enter");
  await java.press("Enter");
  await java.press("Enter");
  await expect(java).toHaveAttribute("aria-expanded", "true");
  await expect(python).toHaveAttribute("aria-expanded", "false");
  await expect(javaPanel).not.toHaveAttribute("inert");
  await expect(javaPanel).toHaveCSS("opacity", "1");

  const frontend = skills
    .locator(".skill-row")
    .filter({ has: page.getByText("Frontend", { exact: true }) });
  await frontend.locator("summary").click();
  await expect(frontend).toHaveAttribute("open");
  await expect(skills.locator("details[open]")).toHaveCount(1);
  await expect(
    skills.locator('details:not([open]) [aria-expanded="true"]'),
  ).toHaveCount(0);
  const fundamentals = frontend.getByRole("button", {
    name: "Fundamentals",
    exact: true,
  });
  await fundamentals.press("Enter");
  const fundamentalPanel = await skillPanel(page, fundamentals);
  for (const name of ["HTML", "CSS", "JavaScript", "TypeScript"]) {
    await expect(
      fundamentalPanel.getByText(name, { exact: true }),
    ).toBeVisible();
  }
  await frontend.getByRole("button", { name: "CSS", exact: true }).click();
  await expect(fundamentals).toHaveAttribute("aria-expanded", "true");
  await expect(
    frontend.getByText("Tailwind CSS", { exact: true }),
  ).toBeVisible();
  await frontend.getByRole("button", { name: "React", exact: true }).click();
  await expect(fundamentals).toHaveAttribute("aria-expanded", "false");
  await expect(fundamentalPanel.locator('[aria-expanded="true"]')).toHaveCount(
    0,
  );
  await expect(
    frontend.getByText("React Router", { exact: true }),
  ).toBeVisible();
  await expect(frontend.getByRole("button", { name: "HTML" })).toHaveCount(0);
  for (const [name, entries] of [
    ["Automation", ["Playwright", "Cypress", "Selenium"]],
    ["Tools", ["npm", "pnpm", "Vite", "webpack", "ESLint", "Oxlint"]],
  ] as const) {
    const group = frontend.getByRole("button", { name, exact: true });
    await group.click();
    await expect(
      frontend.locator('[data-skill-toggle][aria-expanded="true"]'),
    ).toHaveCount(1);
    const panel = await skillPanel(page, group);
    for (const entry of entries) {
      await expect(panel.getByText(entry, { exact: true })).toBeVisible();
    }
  }

  await skills
    .locator("summary")
    .filter({ hasText: /^Backend/ })
    .press("Enter");
  const devops = skills.locator(".skill-row").filter({
    has: page.getByText("DevOps", { exact: true }),
  });
  await devops.locator("summary").press("Enter");
  await expect(devops).toHaveAttribute("open");
  await expect(skills.locator("details[open]")).toHaveCount(1);
});

test("renders the new skills in their groups and a static experience timeline in both languages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [prefix, dataScience, database, machineLearning, title] of [
    [
      "",
      "Data Science",
      "Database",
      "Machine Learning",
      "Programmer Technician",
    ],
    [
      "/pl",
      "Nauka o danych",
      "Bazy danych",
      "Uczenie maszynowe",
      "Technik programista",
    ],
  ]) {
    await open(page, `${prefix}/#skills`);
    const skills = page.locator("#skills");
    const summary = (area: string) =>
      skills.locator("summary").filter({
        has: page.getByText(area, { exact: true }),
      });
    const checkGroup = async (
      group: string,
      technology: string,
      level: string,
    ) => {
      const toggle = skills.getByRole("button", { name: group, exact: true });
      await toggle.press("Enter");
      const panel = await skillPanel(page, toggle);
      await expect(
        panel.locator(`.skill-meter[aria-label^="${technology},"]`),
      ).toHaveAttribute("data-level", level);
    };
    await summary("Backend").press("Enter");
    await checkGroup("API", "REST", "5");
    await checkGroup("CMS", "Strapi", "2");

    await summary("DevOps").press("Enter");
    await checkGroup("Linux", "Proxmox", "3");
    await summary("CI/CD").press("Enter");
    await expect(
      skills.getByRole("img", { name: /^Jenkins,/ }),
    ).toHaveAttribute("data-level", "2");

    await summary(dataScience).press("Enter");
    await checkGroup(database, "MySQL", "3");
    await checkGroup(machineLearning, "scikit-learn", "2");

    const timeline = page.locator("#experience");
    await expect(
      timeline.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(timeline.locator("details")).toHaveCount(0);
  }
});

test("keeps reduced-motion disclosure, filters, and modal controls functional in Polish", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/pl/#skills");
  await expect(page.locator("#skills details[open]")).toHaveCount(0);
  await page
    .locator("#skills summary")
    .filter({ hasText: /^Backend/ })
    .press("Enter");
  const java = page.getByRole("button", { name: "Java", exact: true });
  const panel = await skillPanel(page, java);
  await java.press("Enter");
  await expect(panel).toHaveCSS("opacity", "1");
  await expect(panel).toHaveCSS("transition-duration", "0s");
  await java.press("Space");
  await expect(panel).toHaveCSS("height", "0px");
  await page
    .locator("#skills summary")
    .filter({ hasText: /^Frontend/ })
    .press("Enter");
  for (const name of ["Podstawy", "Automatyzacja", "Narzędzia"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  }

  await open(page, "/pl/projects/");
  const group = filters(page, true);
  await group.getByRole("button", { name: "Platform", exact: true }).click();
  await expect(page.locator(".project-strip-card")).toHaveCount(2);
  await expect(
    group.getByRole("button", { name: "Resetuj", exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator(".project-filter-results")
      .evaluate((element) => element.getAnimations().length),
  ).toBe(0);
  const trigger = page.locator(
    '[data-project-card="repository-showcase"] button[data-project-repositories]',
  );
  await trigger.click();
  const modal = page.locator("#project-repositories-dialog");
  expect(
    await modal.evaluate(
      (element) => element.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
});
