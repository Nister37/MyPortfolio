<script lang="ts">
  import type { DevelopmentStatus } from "../../lib/cms/projects";
  import type { Lang } from "../../data/site-copy";

  export let status: DevelopmentStatus | undefined;
  export let lang: Lang = "en";
</script>

{#if status === "in-progress"}
  <span class="development-status" data-project-development-status>
    {lang === "pl" ? "W trakcie realizacji" : "In Progress"}
  </span>
{/if}

<style>
  .development-status {
    position: absolute;
    z-index: 1;
    inset-block-start: 0.65rem;
    inset-inline-end: 0.65rem;
    max-inline-size: calc(100% - 1.3rem);
    border: 1px solid color-mix(in srgb, #f97316 50%, var(--color-base-300));
    border-radius: 9999px;
    background: color-mix(in srgb, #f97316 15%, var(--color-base-100));
    color: color-mix(in srgb, #f97316 53%, var(--color-base-content));
    padding: 0.18rem 0.55rem;
    font-size: 0.7rem;
    font-weight: 650;
    text-align: end;
  }
</style>
