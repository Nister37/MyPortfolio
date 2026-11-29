<script lang="ts">
  import { onMount } from "svelte";
  import ProjectDevelopmentStatus from "./ProjectDevelopmentStatus.svelte";
  import ProjectRepositoryAction from "./ProjectRepositoryAction.svelte";
  import Code2 from "lucide-svelte/icons/code-2";
  import ExternalLink from "lucide-svelte/icons/external-link";
  import { getProjectStatus } from "../../lib/project-flags";
  import type { Project } from "../../lib/cms/projects";

  export let project: Project;
  export let projectBase = "/projects/";
  export let lang: "en" | "pl" = "en";
  export let headingTag: "h2" | "h3" = "h3";

  let containerEl: HTMLElement;
  let contentEl: HTMLElement;
  let trackEl: HTMLElement;
  let isOverflowing = false;
  let reducedMotion = false;

  function checkOverflow() {
    if (containerEl && contentEl) {
      isOverflowing = contentEl.scrollWidth > containerEl.clientWidth;
    }
  }

  onMount(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let rateFrame = 0;
    const updateMotion = () => {
      reducedMotion = motion.matches;
      cancelAnimationFrame(rateFrame);
    };
    updateMotion();
    motion.addEventListener("change", updateMotion);

    function rampRate(rate: number, duration: number) {
      cancelAnimationFrame(rateFrame);
      if (motion.matches) return;
      const marquee = trackEl
        .getAnimations()
        .find(
          (animation) => animation.effect?.getTiming().iterations === Infinity,
        );
      if (!marquee) return;

      const from = marquee.playbackRate;
      const started = performance.now();
      function step(now: number) {
        if (!marquee || marquee.playState === "idle") return;
        const fraction = Math.min((now - started) / duration, 1);
        const eased = fraction * fraction * (3 - 2 * fraction);
        marquee.updatePlaybackRate(from + (rate - from) * eased);
        if (fraction < 1) rateFrame = requestAnimationFrame(step);
      }
      rateFrame = requestAnimationFrame(step);
    }

    const slow = (event: PointerEvent) => {
      if (event.pointerType === "mouse") rampRate(0.2, 500);
    };
    const resume = (event: PointerEvent) => {
      if (event.pointerType === "mouse") rampRate(1, 600);
    };
    containerEl.addEventListener("pointerenter", slow);
    containerEl.addEventListener("pointerleave", resume);
    checkOverflow();
    const ro = new ResizeObserver(checkOverflow);
    if (containerEl) ro.observe(containerEl);
    return () => {
      cancelAnimationFrame(rateFrame);
      containerEl.removeEventListener("pointerenter", slow);
      containerEl.removeEventListener("pointerleave", resume);
      motion.removeEventListener("change", updateMotion);
      ro.disconnect();
    };
  });

  $: caseStudyLabel = lang === "pl" ? "Studium przypadku" : "Case study";
  $: liveDemoLabel = lang === "pl" ? "Wersja live" : "Live demo";
  $: technologiesLabel = lang === "pl" ? "Technologie" : "Technologies";
  $: status = getProjectStatus(project);
  $: statusLabel = {
    en: {
      team: "Team project",
      personal: "Personal project",
      academic: "Academic project",
    },
    pl: {
      team: "Projekt zespołowy",
      personal: "Projekt własny",
      academic: "Projekt akademicki",
    },
  }[lang][status];
</script>

<article class="project-strip-card">
  <div class="project-strip-card__media relative">
    <ProjectDevelopmentStatus status={project.developmentStatus} {lang} />
    {#if project.coverImageUrl}
      <img src={project.coverImageUrl} alt="" loading="lazy" decoding="async" />
    {:else}
      <div class="project-strip-card__fallback" aria-hidden="true">
        <Code2 size={32} strokeWidth={1.5} />
        <span>{project.categories[0] ?? "Software"}</span>
      </div>
    {/if}
  </div>

  <div class="project-strip-card__body">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
      <span class="font-medium text-primary">
        {project.categories[0] ?? "Software"}
      </span>
      <span class="text-base-content/25" aria-hidden="true">•</span>
      <span class="text-base-content/55">{statusLabel}</span>
    </div>

    <svelte:element
      this={headingTag}
      class="mt-3 text-xl font-semibold leading-snug"
    >
      {project.title}
    </svelte:element>
    <p
      class="project-strip-card__summary mt-3 text-sm leading-relaxed text-base-content/68"
    >
      {project.summary}
    </p>

    <!-- Technologies: all in one line, automatically looped sliding to right when overflowing -->
    <div
      class="tech-marquee-wrapper mt-5"
      bind:this={containerEl}
      aria-label={technologiesLabel}
      role="region"
      tabindex={isOverflowing && reducedMotion ? 0 : undefined}
    >
      <div
        bind:this={trackEl}
        class="tech-marquee-track"
        class:is-sliding={isOverflowing}
      >
        <ul
          class="tech-marquee-list"
          bind:this={contentEl}
          aria-label={technologiesLabel}
        >
          {#each project.stack as item (item)}
            <li class="badge badge-outline badge-sm shrink-0 whitespace-nowrap">
              {item}
            </li>
          {/each}
        </ul>
        {#if isOverflowing && !reducedMotion}
          <ul class="tech-marquee-list" aria-hidden="true">
            {#each project.stack as item (`dup-${item}`)}
              <li
                class="badge badge-outline badge-sm shrink-0 whitespace-nowrap"
              >
                {item}
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>

    <div
      class="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-base-300 pt-5"
    >
      <a
        href={projectBase + project.slug + "/"}
        class="project-strip-card__link"
        data-analytics-event="project-case-study"
        data-analytics-project={project.slug}
      >
        {caseStudyLabel}
        <ExternalLink size={15} aria-hidden="true" />
      </a>

      <ProjectRepositoryAction
        {project}
        className="project-strip-card__link"
        showIcon
      />

      {#if project.liveUrl}
        <a
          href={project.liveUrl}
          class="project-strip-card__link"
          target="_blank"
          rel="noopener noreferrer"
          data-analytics-event="project-live-demo"
          data-analytics-project={project.slug}
        >
          {liveDemoLabel}
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      {/if}
    </div>
  </div>
</article>

<style>
  .tech-marquee-wrapper {
    position: relative;
    width: 100%;
    overflow: hidden;
    mask-image: linear-gradient(
      to right,
      transparent 0,
      black 10px,
      black calc(100% - 10px),
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(
      to right,
      transparent 0,
      black 10px,
      black calc(100% - 10px),
      transparent 100%
    );
  }

  .tech-marquee-track {
    display: flex;
    flex-wrap: nowrap;
    width: max-content;
  }

  .tech-marquee-track.is-sliding {
    animation: slide-to-right 16s linear infinite;
  }

  .tech-marquee-list {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.5rem;
    padding-right: 0.5rem;
    margin: 0;
    list-style: none;
  }

  @keyframes slide-to-right {
    0% {
      transform: translateX(-50%);
    }
    100% {
      transform: translateX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tech-marquee-track.is-sliding {
      animation: none;
    }
    .tech-marquee-wrapper {
      overflow-x: auto;
      mask-image: none;
      -webkit-mask-image: none;
    }
  }
</style>
