<script lang="ts">
  import { onMount } from "svelte";

  export let id = "paint-flow-bg";

  let theme: "dark" | "light" = "dark";
  let ShaderEffect:
    typeof import("./PaintFlowShader.svelte").default | undefined;
  let safetyTimer: number | undefined;
  let paintFrame: number | undefined;
  let ready = false;

  function signalReady() {
    window.clearTimeout(safetyTimer);
    if (ready) return;
    ready = true;
    window.__portfolioShaderReady = true;
    window.__portfolioReady = true;
    window.dispatchEvent(new CustomEvent("portfolio-ready"));
  }

  function handleUnavailable() {
    ShaderEffect = undefined;
    signalReady();
  }

  onMount(() => {
    const root = document.documentElement;
    const updateTheme = () => {
      theme = root.dataset.theme === "portfolio-light" ? "light" : "dark";
    };
    updateTheme();
    const themeObserver = new MutationObserver(updateTheme);
    themeObserver.observe(root, { attributeFilter: ["data-theme"] });

    let active = true;
    if ("gpu" in navigator && navigator.gpu) {
      // Keep the existing CSS gradient visible while the above-the-fold effect loads.
      safetyTimer = window.setTimeout(signalReady, 2000);
      void import("./PaintFlowShader.svelte")
        .then(({ default: effect }) => {
          if (!active) return;
          ShaderEffect = effect;
          paintFrame = requestAnimationFrame(() => {
            paintFrame = requestAnimationFrame(signalReady);
          });
        })
        .catch(() => {
          if (active) handleUnavailable();
        });
    } else {
      signalReady();
    }

    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
      if (paintFrame !== undefined) cancelAnimationFrame(paintFrame);
      themeObserver.disconnect();
    };
  });
</script>

{#if ShaderEffect}
  <div {id} class="paint-flow-shader-wrapper theme-{theme}" aria-hidden="true">
    <svelte:component
      this={ShaderEffect}
      onready={signalReady}
      onunavailable={handleUnavailable}
    />
    <div class="shader-fade" aria-hidden="true"></div>
  </div>
{:else}
  <!-- The gradient also covers browsers without WebGPU. -->
  <div {id} class="paint-flow-fallback theme-{theme}" aria-hidden="true"></div>
{/if}

<style>
  .paint-flow-shader-wrapper {
    position: absolute;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
    transition: opacity 0.5s ease;
  }

  .paint-flow-shader-wrapper.theme-dark {
    opacity: 0.85;
  }

  .paint-flow-shader-wrapper.theme-light {
    opacity: 0.6;
  }

  :global(.paint-flow-canvas) {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
  }

  :global(.paint-flow-canvas canvas) {
    width: 100% !important;
    height: 100% !important;
    display: block !important;
  }

  .shader-fade {
    position: absolute;
    inset: 0;
    pointer-events: none;
    transition: background 0.5s ease;
  }

  .paint-flow-shader-wrapper.theme-dark .shader-fade {
    background:
      radial-gradient(
        ellipse 65% 75% at 20% 35%,
        color-mix(in srgb, var(--color-base-100) 45%, transparent) 0%,
        color-mix(in srgb, var(--color-base-100) 15%, transparent) 65%,
        transparent 100%
      ),
      linear-gradient(
        to bottom,
        transparent 0%,
        transparent 70%,
        var(--color-base-100) 100%
      );
  }

  .paint-flow-shader-wrapper.theme-light .shader-fade {
    background:
      radial-gradient(
        ellipse 70% 80% at 25% 40%,
        color-mix(in srgb, var(--color-base-100) 65%, transparent) 0%,
        color-mix(in srgb, var(--color-base-100) 30%, transparent) 70%,
        transparent 100%
      ),
      linear-gradient(
        to bottom,
        transparent 0%,
        transparent 65%,
        var(--color-base-100) 100%
      );
  }

  .paint-flow-fallback {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }

  .paint-flow-fallback.theme-dark {
    background:
      radial-gradient(
        circle at 10% 80%,
        rgba(108, 225, 230, 0.28),
        transparent 55%
      ),
      radial-gradient(
        circle at 80% 20%,
        rgba(83, 38, 168, 0.32),
        transparent 55%
      ),
      radial-gradient(
        circle at 20% 70%,
        rgba(130, 227, 84, 0.22),
        transparent 50%
      ),
      radial-gradient(
        circle at 60% 60%,
        rgba(185, 90, 180, 0.25),
        transparent 55%
      ),
      var(--color-base-100);
  }

  .paint-flow-fallback.theme-light {
    background:
      radial-gradient(
        circle at 10% 80%,
        rgba(108, 225, 230, 0.18),
        transparent 55%
      ),
      radial-gradient(
        circle at 80% 20%,
        rgba(83, 38, 168, 0.2),
        transparent 55%
      ),
      radial-gradient(
        circle at 20% 70%,
        rgba(130, 227, 84, 0.15),
        transparent 50%
      ),
      radial-gradient(
        circle at 60% 60%,
        rgba(185, 90, 180, 0.18),
        transparent 55%
      ),
      var(--color-base-100);
  }
</style>
