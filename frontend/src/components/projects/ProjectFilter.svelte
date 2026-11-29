<script lang="ts">
  import type { Project } from "../../lib/cms/projects";
  import ProjectStrip from "./ProjectStrip.svelte";

  export let projects: Project[] = [];
  export let projectBase = "/projects/";
  export let lang: "en" | "pl" = "en";

  let selected: string[] = [];
  let filters: HTMLElement;

  $: labels =
    lang === "pl"
      ? {
          reset: "Resetuj",
          filters: "Filtruj projekty według kategorii",
          empty: "Brak projektów pasujących do filtrów.",
        }
      : {
          reset: "Reset",
          filters: "Filter projects by category",
          empty: "No projects match the selected filters.",
        };

  $: categories = [
    ...new Set(projects.flatMap((project) => project.categories)),
  ];
  $: visibleProjects =
    selected.length === 0
      ? projects
      : projects.filter((project) =>
          project.categories.some((category) => selected.includes(category)),
        );

  function toggleCategory(category: string) {
    selected = selected.includes(category)
      ? selected.filter((active) => active !== category)
      : [...selected, category];
  }

  function resetFilters() {
    filters.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    selected = [];
  }

  function animateHeight(node: HTMLElement) {
    const content = node.firstElementChild;
    if (!content) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let height = content.getBoundingClientRect().height;
    let animation: Animation | undefined;
    node.style.height = `${height}px`;

    const observer = new ResizeObserver(() => {
      const next = content.getBoundingClientRect().height;
      if (next === height) return;
      const from = node.getBoundingClientRect().height;
      animation?.cancel();
      height = next;
      node.style.height = `${height}px`;
      if (!reduce.matches) {
        animation = node.animate(
          [{ height: `${from}px` }, { height: `${height}px` }],
          { duration: 420, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
        );
      }
    });
    observer.observe(content);

    return {
      destroy() {
        observer.disconnect();
        animation?.cancel();
      },
    };
  }
</script>

<div class="space-y-6">
  <div
    bind:this={filters}
    class="flex flex-wrap gap-2"
    role="group"
    aria-label={labels.filters}
  >
    {#each categories as category (category)}
      <button
        type="button"
        class="btn btn-sm mobile-touch-target"
        class:btn-primary={selected.includes(category)}
        class:btn-outline={!selected.includes(category)}
        on:click={() => toggleCategory(category)}
        aria-pressed={selected.includes(category)}
      >
        {category}
      </button>
    {/each}
    <div class="filter-reset" class:active={selected.length > 0}>
      <div class="filter-reset__clip">
        <button
          type="button"
          class="btn btn-error btn-sm mobile-touch-target"
          disabled={selected.length === 0}
          on:click={resetFilters}
        >
          {labels.reset}
        </button>
      </div>
    </div>
  </div>

  <div class="project-filter-results" use:animateHeight>
    <div>
      {#if visibleProjects.length > 0}
        <ProjectStrip
          projects={visibleProjects}
          {projectBase}
          {lang}
          headingTag="h2"
          animateLayout
        />
      {:else}
        <p class="py-12 text-center text-base-content/50" role="status">
          {labels.empty}
        </p>
      {/if}
    </div>
  </div>
</div>

<style>
  .project-filter-results {
    overflow: clip;
    overflow-clip-margin: 0.75rem;
  }

  .filter-reset {
    display: grid;
    grid-template-columns: 0fr;
    opacity: 0;
    visibility: hidden;
    transform: scale(0.96);
    transform-origin: left center;
    transition:
      grid-template-columns 280ms ease,
      opacity 220ms ease,
      transform 280ms ease,
      visibility 0s 280ms;
  }

  .filter-reset.active {
    grid-template-columns: 1fr;
    opacity: 1;
    visibility: visible;
    transform: scale(1);
    transition-delay: 0s;
  }

  .filter-reset__clip {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .filter-reset {
      transition: none;
    }
  }
</style>
