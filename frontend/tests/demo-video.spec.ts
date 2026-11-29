import { expect, test, type Locator, type Page } from "@playwright/test";
import demoAssets from "./fixtures/demo-assets.json" with { type: "json" };

const tracker = "https://umami-production-59f2.up.railway.app";

test.beforeEach(async ({ context }) => {
  await context.route(`${tracker}/**`, (route) => route.abort());
});

async function expectCenteredPlayIcon(section: Locator) {
  const frame = section.locator("[data-demo-video-frame]");
  const icon = section.locator("[data-demo-video-play-icon]");
  await icon.scrollIntoViewIfNeeded();
  await expect(icon).toBeInViewport({ ratio: 1 });
  const stage = (await frame.boundingBox())!;
  const play = (await icon.boundingBox())!;
  expect(play.width).toBeGreaterThan(60);
  expect(play.x + play.width / 2).toBeCloseTo(stage.x + stage.width / 2, 0);
  expect(play.y + play.height / 2).toBeCloseTo(stage.y + stage.height / 2, 0);
}

test("plays the Air Freight preview demo with English captions", async ({
  page,
}) => {
  await page.goto("/projects/air-freight-operations/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);

  const section = page.locator("[data-demo-video-section]");
  await expect(section.locator("[data-demo-video-title]")).toHaveText(
    "Air Freight Operations walkthrough",
  );
  await expect(section.locator("video")).toHaveCount(0);
  await expectCenteredPlayIcon(section);
  await section.locator("[data-demo-video-trigger]").click();

  const video = section.locator("video");
  await expect(video).toHaveAttribute("controls", "");
  await expect(video.locator("track")).toHaveAttribute("srclang", "en");
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);
});

test("keeps Play disabled during island hydration and accepts the first click", async ({
  page,
}) => {
  const bundle = /\/ProjectVideo\.[^/]+\.js$/;
  let releaseBundle!: () => void;
  const holdBundle = new Promise<void>((resolve) => {
    releaseBundle = resolve;
  });
  await page.route(bundle, async (route) => {
    await holdBundle;
    await route.continue();
  });

  const trigger = page.locator("[data-demo-video-trigger]");
  try {
    const requested = page.waitForRequest(bundle);
    await page.goto("/projects/servicepulse/", {
      waitUntil: "domcontentloaded",
    });
    await trigger.scrollIntoViewIfNeeded();
    await requested;
    await expect(trigger).toBeDisabled();
    await expect(page.locator("[data-demo-video-player]")).toHaveCount(0);
  } finally {
    releaseBundle();
  }

  await expect(trigger).toBeEnabled();
  await trigger.click();
  await expect(page.locator("[data-demo-video-player]")).toBeVisible();
});

test.describe("real portfolio demo recordings", () => {
  test.skip(
    !process.env.DEMO_VIDEO_FIXTURE_MEDIA_DIR,
    "Set DEMO_VIDEO_FIXTURE_MEDIA_DIR to the local recording folder",
  );

  for (const demo of demoAssets) {
    test(`plays the original ${demo.name} export on its Polish route`, async ({
      page,
    }) => {
      await page.goto(`/pl/projects/${demo.slug}/`);
      const section = page.locator("[data-demo-video-section]");
      await expect(
        section.getByRole("heading", { name: "Prezentacja projektu" }),
      ).toBeVisible();
      const poster = section.locator("[data-demo-video-trigger] img");
      await expect
        .poll(() =>
          poster.evaluate((img) => (img as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      await section.locator("[data-demo-video-trigger]").click();

      const player = section.locator("video");
      await expect(player.locator("track")).toHaveAttribute("srclang", "en");
      await expect(player.locator("track")).not.toHaveAttribute("default");
      await expect
        .poll(() =>
          player.evaluate((element) => {
            const video = element as HTMLVideoElement;
            const track = video.textTracks[0];
            if (track?.mode === "disabled") track.mode = "hidden";
            return {
              duration: Math.round(video.duration),
              playing: video.currentTime > 0,
              hasCaptions: (track?.cues?.length ?? 0) > 0,
            };
          }),
        )
        .toEqual({
          duration: demo.durationSeconds,
          playing: true,
          hasCaptions: true,
        });
    });
  }

  for (const slug of ["catsos", "packplay"]) {
    test(`omits the walkthrough and its layout on both ${slug} routes`, async ({
      page,
    }) => {
      for (const prefix of ["", "/pl"]) {
        const response = await page.goto(`${prefix}/projects/${slug}/`);
        expect(response?.status()).toBe(200);
        await expect(page.locator("[data-demo-video-section]")).toHaveCount(0);
        await expect(page.locator("video")).toHaveCount(0);
        await expect(
          page.getByRole("heading", {
            name: /^(Project Walkthrough|Prezentacja projektu)$/,
          }),
        ).toHaveCount(0);
      }
    });
  }
});

async function installUmamiSpy(page: Page, storageKey = "demo-video-events") {
  await page.route(`${tracker}/script.js`, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.umami = {
        track(name, data) {
          const calls = JSON.parse(sessionStorage.getItem(${JSON.stringify(storageKey)}) || "[]");
          sessionStorage.setItem(${JSON.stringify(storageKey)}, JSON.stringify([...calls, [name, data]]));
          return Promise.resolve();
        }
      };`,
    }),
  );
}

test("lazy-loads materialized video assets, plays with synced WebVTT subtitles, seeks, and supports multi-video switching on desktop", async ({
  page,
}) => {
  const mediaRequests: string[] = [];
  page.on("request", (request) => {
    const pathname = new URL(request.url()).pathname;
    if (/\.(mp4|webm|vtt)$/i.test(pathname)) {
      mediaRequests.push(pathname);
    }
  });

  await page.goto("/projects/localized-case-study/");
  await expect(page.locator("#site-preloader")).toHaveCount(0);

  const section = page.locator("[data-demo-video-section]");
  await expect(section).toBeVisible();
  await expect(
    section.getByRole("heading", { name: "Project Walkthrough", exact: true }),
  ).toBeVisible();
  await expect(section.locator("[data-demo-video-title]")).toHaveText(
    "End-to-End Platform Walkthrough",
  );
  await expect(section.locator("[data-demo-video-duration]")).toHaveText(
    "2:39",
  );
  await expect(section.locator("[data-demo-video-captions-badge]")).toHaveText(
    "CC",
  );

  // Placement: walkthrough appears below introduction and above technical highlights & case study prose.
  const orderOk = await page.evaluate(() => {
    const heading = document.querySelector("h1");
    const walkthrough = document.querySelector("[data-demo-video-section]");
    const highlights = Array.from(document.querySelectorAll("h2")).find(
      (node) => node.textContent?.trim() === "Technical highlights",
    );
    const problem = Array.from(document.querySelectorAll("h2")).find(
      (node) => node.textContent?.trim() === "Problem",
    );
    if (!heading || !walkthrough || !highlights || !problem) return false;
    return (
      Boolean(
        heading.compareDocumentPosition(walkthrough) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ) &&
      Boolean(
        walkthrough.compareDocumentPosition(highlights) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ) &&
      Boolean(
        highlights.compareDocumentPosition(problem) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      )
    );
  });
  expect(orderOk).toBe(true);

  // Verify responsive 16:9 aspect ratio on media frame.
  const frameBox = await section
    .locator("[data-demo-video-frame]")
    .boundingBox();
  expect(frameBox).not.toBeNull();
  expect(frameBox!.width / frameBox!.height).toBeCloseTo(16 / 9, 1);

  // Poster uses build-time materialized same-origin static asset.
  const posterImg = section.locator("[data-demo-video-trigger] img");
  await expect(posterImg).toHaveAttribute(
    "src",
    /^\/media\/demos\/[0-9a-f]{12}-primary-poster\.webp$/,
  );

  // Zero video or subtitle downloads before user interaction (no autoplay / pre-fetch).
  await expect(section.locator("video")).toHaveCount(0);
  expect(mediaRequests).toEqual([]);

  // Invalid video entries are sanitized out, leaving exactly 2 valid options.
  const switcherButtons = section.locator("[data-demo-video-option]");
  await expect(switcherButtons).toHaveCount(2);
  await expect(switcherButtons.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(switcherButtons.nth(1)).toHaveAttribute("aria-pressed", "false");

  // Activate player via user click and confirm same-origin materialized video & VTT assets.
  await section.locator("[data-demo-video-trigger]").click();
  const video = section.locator("video[data-demo-video-player]");
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("controls", "");
  await expect(video).toHaveAttribute(
    "src",
    /^\/media\/demos\/[0-9a-f]{12}-primary-walkthrough\.mp4$/,
  );
  await expect(video.locator("track")).toHaveAttribute(
    "src",
    /^\/media\/demos\/[0-9a-f]{12}-primary-subtitles\.vtt$/,
  );

  // Wait for video metadata + WebVTT cues to load.
  await expect
    .poll(() =>
      video.evaluate((el) => {
        const media = el as HTMLVideoElement;
        return media.readyState >= 1 && media.duration > 0;
      }),
    )
    .toBe(true);

  await expect
    .poll(() =>
      video.evaluate((el) => {
        const track = (el as HTMLVideoElement).textTracks[0];
        if (track && track.mode === "disabled") track.mode = "showing";
        return track?.cues?.length ?? 0;
      }),
    )
    .toBe(2);

  // Verify seeking, playback speed, volume, fullscreen capability, and synchronized cue text.
  const playbackChecks = await video.evaluate(async (el) => {
    const media = el as HTMLVideoElement;
    media.pause();
    media.muted = true;
    media.volume = 0.5;
    media.playbackRate = 1.5;

    const seekTo = (time: number) =>
      new Promise<void>((resolve) => {
        media.addEventListener("seeked", () => resolve(), { once: true });
        media.currentTime = time;
      });

    await seekTo(0.6);
    const cue1 = Array.from(media.textTracks[0]?.activeCues ?? [])
      .map((cue) => (cue as VTTCue).text)
      .join(" ");

    await seekTo(2.5);
    const cue2 = Array.from(media.textTracks[0]?.activeCues ?? [])
      .map((cue) => (cue as VTTCue).text)
      .join(" ");

    return {
      duration: media.duration,
      currentTime: media.currentTime,
      playbackRate: media.playbackRate,
      volume: media.volume,
      cue1,
      cue2,
    };
  });

  expect(playbackChecks.duration).toBeGreaterThanOrEqual(3.5);
  expect(playbackChecks.currentTime).toBeGreaterThanOrEqual(2.4);
  expect(playbackChecks.playbackRate).toBe(1.5);
  expect(playbackChecks.volume).toBe(0.5);
  expect(
    await video.evaluate(async (media) => {
      await media.requestFullscreen();
      const enteredFullscreen = document.fullscreenElement === media;
      await document.exitFullscreen();
      return enteredFullscreen;
    }),
  ).toBe(true);
  expect(playbackChecks.cue1).toContain("First subtitle cue for walkthrough.");
  expect(playbackChecks.cue2).toContain("Second subtitle cue after seeking.");

  // Verify HTTP 206 Partial Content Range support on same-origin video asset.
  const videoSrc = await video.getAttribute("src");
  const rangeRes = await page.request.get(videoSrc!, {
    headers: { Range: "bytes=0-127" },
  });
  expect(rangeRes.status()).toBe(206);
  expect(rangeRes.headers()["content-range"]).toMatch(/^bytes 0-127\/\d+$/);
  expect(await rangeRes.body()).toHaveLength(128);
  expect(rangeRes.headers()["content-type"]).toContain("video/mp4");

  // Switch to the second clip: resets back to poster facade (no unrequested download/autoplay).
  const requestsBeforeSwitch = mediaRequests.length;
  await switcherButtons.nth(1).click();
  await expect(switcherButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(section.locator("[data-demo-video-title]")).toHaveText(
    "Architecture Deep Dive Clip",
  );
  await expect(section.locator("video")).toHaveCount(0);
  await expect(section.locator("[data-demo-video-trigger]")).toBeVisible();
  expect(mediaRequests.length).toBe(requestsBeforeSwitch);

  // Activate second clip cleanly (no poster, no subtitles).
  await section.locator("[data-demo-video-trigger]").click();
  const secondVideo = section.locator("video[data-demo-video-player]");
  await expect(secondVideo).toBeVisible();
  await expect(secondVideo).toHaveAttribute(
    "src",
    /^\/media\/demos\/[0-9a-f]{12}-architecture-clip\.mp4$/,
  );
  await expect(secondVideo.locator("track")).toHaveCount(0);
});

test.describe("Polish mobile layout and light theme", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test("renders localized Polish walkthrough in light theme without overflow and reuses same-origin assets", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("portfolio-theme", "portfolio-light"),
    );

    const mediaRequests: string[] = [];
    page.on("request", (request) => {
      const pathname = new URL(request.url()).pathname;
      if (/\.(mp4|webm|vtt)$/i.test(pathname)) {
        mediaRequests.push(pathname);
      }
    });

    await page.goto("/pl/projects/zlokalizowane-studium/");
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      "portfolio-light",
    );

    const section = page.locator("[data-demo-video-section]");
    await expect(
      section.getByRole("heading", {
        name: "Prezentacja projektu",
        exact: true,
      }),
    ).toBeVisible();
    await expect(section.locator("[data-demo-video-title]")).toHaveText(
      "Prezentacja działania platformy",
    );
    await expect(
      section.locator("[data-demo-video-description]"),
    ).toContainText("Polski opis prezentacji");
    await expect(
      section.locator("[data-demo-video-captions-badge]"),
    ).toHaveText("Napisy");

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(mediaRequests).toEqual([]);

    await expectCenteredPlayIcon(section);
    await section.locator("[data-demo-video-trigger]").tap();
    const video = section.locator("video[data-demo-video-player]");
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute(
      "src",
      /^\/media\/demos\/[0-9a-f]{12}-primary-walkthrough\.mp4$/,
    );
    await expect
      .poll(() => video.evaluate((el) => (el as HTMLVideoElement).currentTime))
      .toBeGreaterThan(0);

    await page.goto("/pl/projects/single-repository-project/");
    await page.locator("[data-demo-video-trigger]").tap();
    const fallback = page.locator("[data-demo-video-fallback]");
    const retry = fallback.getByRole("button", { name: "Spróbuj ponownie" });
    await retry.scrollIntoViewIfNeeded();
    await expect(retry).toBeInViewport({ ratio: 1 });
    await retry.tap();
    await expect(fallback).toBeVisible();
  });
});

test("supports keyboard activation and yields custom cursor to native video controls", async ({
  page,
}) => {
  await page.goto("/projects/localized-case-study/");
  await page.waitForFunction(() => window.__portfolioCursorReady);

  const trigger = page.locator("[data-demo-video-trigger]");
  await trigger.scrollIntoViewIfNeeded();
  const box = await trigger.boundingBox();
  expect(box).not.toBeNull();

  // Hovering poster play trigger activates custom cursor hover state.
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  const cursor = page.locator(".cursor");
  await expect(cursor).toHaveCSS("visibility", "visible");
  await expect(cursor).toHaveClass(/\bhover\b/);

  // Keyboard activation mounts native <video>, moves focus to it, and switches to native cursor.
  await trigger.focus();
  await page.keyboard.press("Enter");

  const video = page.locator("video[data-demo-video-player]");
  await expect(video).toBeVisible();
  await expect(video).toBeFocused();
  await expect(cursor).toHaveCSS("visibility", "hidden");
  await expect(page.locator("html")).not.toHaveClass(/has-custom-cursor/);
});

test("hides walkthrough section when missing or invalid and renders graceful fallback when video asset fails", async ({
  page,
}) => {
  // Missing demoVideos completely hides the walkthrough section.
  await page.goto("/projects/repository-showcase/");
  await expect(page.locator("[data-demo-video-section]")).toHaveCount(0);

  // Only invalid/unsafe demoVideos are stripped and hide the section cleanly.
  await page.goto("/projects/example-project/");
  await expect(page.locator("[data-demo-video-section]")).toHaveCount(0);
  await expect(
    page.locator('video, [src^="javascript:"], [href^="javascript:"]'),
  ).toHaveCount(0);

  // Broken 404 video renders localized accessible fallback UI with retry action.
  await page.goto("/projects/single-repository-project/");
  const enSection = page.locator("[data-demo-video-section]");
  await expect(enSection).toBeVisible();
  await enSection.locator("[data-demo-video-trigger]").click();

  const enFallback = enSection.locator("[data-demo-video-fallback]");
  await expect(enFallback).toBeVisible();
  await expect(enFallback).toHaveAttribute("role", "alert");
  await expect(enFallback).toContainText("Video currently unavailable");
  await expect(
    enFallback.getByRole("button", { name: "Try again" }),
  ).toBeVisible();

  // Polish route displays Polish fallback message.
  await page.goto("/pl/projects/single-repository-project/");
  const plSection = page.locator("[data-demo-video-section]");
  await plSection.locator("[data-demo-video-trigger]").click();
  const plFallback = plSection.locator("[data-demo-video-fallback]");
  await expect(plFallback).toBeVisible();
  await expect(plFallback).toContainText("Wideo jest obecnie niedostępne");
  await expect(
    plFallback.getByRole("button", { name: "Spróbuj ponownie" }),
  ).toBeVisible();
});

test("tracks deduplicated Umami play, 25/50/75 progress, and complete events and survives tracker failures", async ({
  page,
}) => {
  await installUmamiSpy(page);
  await page.goto("/projects/localized-case-study/");
  await page.waitForFunction(() => Boolean(window.umami));

  const section = page.locator("[data-demo-video-section]");
  await section.locator("[data-demo-video-trigger]").click();
  const video = section.locator("video[data-demo-video-player]");
  await expect
    .poll(() =>
      video.evaluate((el) => {
        const media = el as HTMLVideoElement;
        return media.readyState >= 1 && media.duration > 0;
      }),
    )
    .toBe(true);

  await video.evaluate(async (el) => {
    const media = el as HTMLVideoElement;
    media.pause();
    media.dispatchEvent(new Event("play"));
    media.dispatchEvent(new Event("play"));

    const seekAndTick = (ratio: number) =>
      new Promise<void>((resolve) => {
        media.addEventListener(
          "seeked",
          () => {
            media.dispatchEvent(new Event("timeupdate"));
            resolve();
          },
          { once: true },
        );
        media.currentTime = Math.min(media.duration * ratio, media.duration);
      });

    await seekAndTick(0.3);
    await seekAndTick(0.55);
    await seekAndTick(0.8);
    // Repeated backward/forward seeks must never emit duplicate milestone events.
    await seekAndTick(0.26);
    await seekAndTick(0.82);

    media.dispatchEvent(new Event("ended"));
    media.dispatchEvent(new Event("ended"));
  });

  const events = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("demo-video-events") ?? "[]"),
  );
  expect(events).toEqual([
    [
      "demo-video-play",
      { project: "localized-case-study", video: "primary-walkthrough" },
    ],
    [
      "demo-video-progress",
      {
        project: "localized-case-study",
        video: "primary-walkthrough",
        progress: "25%",
      },
    ],
    [
      "demo-video-progress",
      {
        project: "localized-case-study",
        video: "primary-walkthrough",
        progress: "50%",
      },
    ],
    [
      "demo-video-progress",
      {
        project: "localized-case-study",
        video: "primary-walkthrough",
        progress: "75%",
      },
    ],
    [
      "demo-video-complete",
      { project: "localized-case-study", video: "primary-walkthrough" },
    ],
  ]);

  // Verify tracker throwing an error never interrupts playback or triggers pageerror.
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.route(`${tracker}/script.js`, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.umami = {
        track() {
          throw new Error("Simulated analytics outage");
        }
      };`,
    }),
  );

  await page.goto("/pl/projects/zlokalizowane-studium/");
  await page.waitForFunction(() => Boolean(window.umami));
  await page.locator("[data-demo-video-trigger]").click();
  const plVideo = page.locator("video[data-demo-video-player]");
  await expect
    .poll(() =>
      plVideo.evaluate((el) => (el as HTMLVideoElement).readyState >= 1),
    )
    .toBe(true);
  await plVideo.evaluate((el) => {
    const media = el as HTMLVideoElement;
    media.dispatchEvent(new Event("play"));
    media.currentTime = media.duration * 0.5;
    media.dispatchEvent(new Event("timeupdate"));
    media.dispatchEvent(new Event("ended"));
  });

  expect(pageErrors).toEqual([]);
  await expect(plVideo).toBeVisible();
});
