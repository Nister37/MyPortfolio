<script lang="ts">
  import { onMount } from "svelte";

  let cursor: HTMLDivElement;

  const INTERACTIVE =
    "a[href], button, [role='button'], input, textarea, select, label, summary, details, .skill-card, .project-card, .project-strip-card, .project-strip-card__fallback, .timeline-card, .certificate-card";
  const NATIVE_CURSOR =
    "select, option, iframe, embed, video, dialog[open], .certificate-preview__frame, .certificate-preview__viewport";
  const POINTER_KEY = "portfolio-pointer";

  type Point = { x: number; y: number };

  onMount(() => {
    const mouse = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const root = document.documentElement;
    const listeners = new AbortController();
    const { signal } = listeners;
    let point: Point | undefined;
    let hasMouseInput = false;
    let x = 0;
    let y = 0;
    let motionFrame = 0;
    let hoverFrame = 0;
    let restoreFrame = 0;

    function syncHover() {
      hoverFrame = 0;
      const hit =
        point &&
        mouse.matches &&
        document.visibilityState === "visible" &&
        document.hasFocus()
          ? document.elementFromPoint(point.x, point.y)
          : null;
      const native =
        Boolean(document.fullscreenElement) ||
        Boolean(hit?.closest(NATIVE_CURSOR));
      // A fresh native document can report cursor:none before the OS applies
      // it. In-document Astro navigation retains the actual pointer state.
      root.classList.toggle(
        "has-custom-cursor",
        hit !== null && !native && (hasMouseInput || hit.matches(":hover")),
      );
      const interactive = hit?.closest(INTERACTIVE);
      cursor.classList.toggle(
        "hover",
        !native &&
          Boolean(
            interactive &&
            !interactive.matches(":disabled, [aria-disabled='true']"),
          ),
      );
    }

    function queueHover() {
      if (point && !hoverFrame) hoverFrame = requestAnimationFrame(syncHover);
    }

    function renderPosition() {
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }

    function animatePosition() {
      motionFrame = 0;
      if (!point) return;
      const dx = point.x - x;
      const dy = point.y - y;
      if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
        ({ x, y } = point);
      } else {
        x += dx * 0.18;
        y += dy * 0.18;
        motionFrame = requestAnimationFrame(animatePosition);
      }
      renderPosition();
    }

    function setPoint(next: Point) {
      if (!point) {
        ({ x, y } = next);
        renderPosition();
      } else if (!motionFrame && (next.x !== x || next.y !== y)) {
        motionFrame = requestAnimationFrame(animatePosition);
      }
      point = next;
      queueHover();
    }

    function clearPoint() {
      point = undefined;
      hasMouseInput = false;
      cancelAnimationFrame(motionFrame);
      cancelAnimationFrame(hoverFrame);
      cancelAnimationFrame(restoreFrame);
      motionFrame = 0;
      restoreFrame = 0;
      cursor.classList.remove("press");
      syncHover();
    }

    function onPointer(event: PointerEvent) {
      if (event.isTrusted && mouse.matches && event.pointerType === "mouse") {
        hasMouseInput = true;
        setPoint({ x: event.clientX, y: event.clientY });
      }
    }

    // Astro's static pages use native document navigation. Pass only the
    // current viewport position to the next document in the same tab.
    function onPageHide() {
      try {
        if (point && mouse.matches)
          sessionStorage.setItem(POINTER_KEY, JSON.stringify(point));
        else sessionStorage.removeItem(POINTER_KEY);
      } catch {
        // Storage may be unavailable in private or restricted contexts.
      }
      clearPoint();
    }

    function restorePoint() {
      try {
        const saved = sessionStorage.getItem(POINTER_KEY);
        sessionStorage.removeItem(POINTER_KEY);
        if (!saved || !mouse.matches || point) return;

        const previous: Partial<Point> | null = JSON.parse(saved);
        if (
          typeof previous?.x === "number" &&
          previous.x >= 0 &&
          previous.x < innerWidth &&
          typeof previous.y === "number" &&
          previous.y >= 0 &&
          previous.y < innerHeight
        ) {
          setPoint({ x: previous.x, y: previous.y });
        }
      } catch {
        // Fall back to the system cursor until a pointer position is known.
      }
    }

    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const observer = new MutationObserver((records) => {
      // Cursor transforms and styling changes do not change the hit target.
      if (records.some(({ target }) => !cursor.contains(target))) queueHover();
    });
    function observePage() {
      observer.disconnect();
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          "aria-disabled",
          "class",
          "disabled",
          "hidden",
          "href",
          "inert",
          "open",
          "role",
          "style",
        ],
      });
      cancelAnimationFrame(hoverFrame);
      syncHover();
    }
    observePage();

    if (
      document.referrer.startsWith(location.origin + "/") ||
      navigation?.type === "back_forward" ||
      navigation?.type === "reload"
    ) {
      restorePoint();
    }

    window.addEventListener(
      "pageshow",
      (event) => {
        if (event.persisted) {
          // A restored page can receive pageshow before the outgoing page's pagehide.
          restoreFrame = requestAnimationFrame(() => {
            restoreFrame = 0;
            restorePoint();
          });
        }
        queueHover();
      },
      { signal },
    );
    window.addEventListener("pagehide", onPageHide, { signal });
    window.addEventListener("pointermove", onPointer, {
      signal,
      passive: true,
    });
    window.addEventListener("pointerover", onPointer, {
      signal,
      passive: true,
    });
    window.addEventListener("pointerout", queueHover, {
      signal,
      passive: true,
    });
    root.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType === "mouse") clearPoint();
      },
      { signal },
    );
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType !== "mouse") clearPoint();
        else if (mouse.matches) {
          onPointer(event);
          cursor.classList.add("press");
        }
      },
      { signal },
    );

    const release = () => cursor.classList.remove("press");
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
    window.addEventListener(
      "blur",
      () => {
        release();
        queueHover();
      },
      { signal },
    );
    window.addEventListener("focus", queueHover, { signal });
    window.addEventListener("resize", queueHover, { signal });
    window.addEventListener("scroll", queueHover, {
      signal,
      capture: true,
      passive: true,
    });
    document.addEventListener("visibilitychange", queueHover, { signal });
    document.addEventListener(
      "astro:before-swap",
      ({ viewTransition }) => {
        // A transition snapshot can still cover the destination at page-load.
        void viewTransition.finished.then(queueHover, queueHover);
      },
      { signal },
    );
    document.addEventListener("astro:after-swap", observePage, { signal });
    document.addEventListener("astro:page-load", queueHover, { signal });
    document.addEventListener("fullscreenchange", queueHover, { signal });
    document.addEventListener("load", queueHover, { signal, capture: true });
    document.addEventListener("transitionend", queueHover, { signal });
    document.addEventListener("animationend", queueHover, { signal });
    window.addEventListener("portfolio-hide-cursor", queueHover, { signal });
    window.addEventListener("portfolio-show-cursor", queueHover, { signal });
    mouse.addEventListener("change", clearPoint, { signal });

    window.__portfolioCursorReady = true;
    window.dispatchEvent(new CustomEvent("portfolio-cursor-ready"));

    return () => {
      listeners.abort();
      observer.disconnect();
      clearPoint();
    };
  });
</script>

<div bind:this={cursor} class="cursor" aria-hidden="true">
  <svg
    width="22"
    height="24"
    viewBox="0 0 22 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    overflow="visible"
  >
    <path
      class="cursor-path"
      d="M0 0 L18 11 L9 14 L5 22 Z"
      stroke-width="1.6"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
  </svg>
</div>

<style>
  .cursor {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
    z-index: 2147483647 !important;
    opacity: 0;
    visibility: hidden;
    will-change: transform, opacity;
    transition: opacity 0.2s ease;
  }

  .cursor svg {
    display: block;
    filter: drop-shadow(0 1px 2px rgb(0 0 0 / 0.25));
    transition: filter 0.18s ease;
  }

  /* Default: primary fill, base-100 outline. */
  .cursor :global(.cursor-path) {
    fill: var(--color-primary, #6366f1);
    stroke: var(--color-base-100, #fff);
    transition:
      fill 0.18s ease,
      stroke 0.18s ease;
  }

  /* Hover/press feedback changes color + glow only — no shape, size, or
     position change, so the tip stays pixel-stable on interactive elements. */
  .cursor:global(.hover) svg {
    filter: drop-shadow(
        0 0 6px
          color-mix(in srgb, var(--color-primary, #6366f1) 70%, transparent)
      )
      drop-shadow(0 1px 2px rgb(0 0 0 / 0.25));
  }
  .cursor:global(.hover) :global(.cursor-path) {
    fill: var(--color-base-100, #fff);
    stroke: var(--color-primary, #6366f1);
  }

  .cursor:global(.press) :global(.cursor-path) {
    fill: color-mix(in srgb, var(--color-primary, #6366f1) 75%, #000);
    stroke: var(--color-base-100, #fff);
  }

  :global(html.has-custom-cursor) .cursor {
    opacity: 1;
    visibility: visible;
  }
</style>
