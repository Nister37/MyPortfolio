<script lang="ts">
  import { onMount, tick } from "svelte";
  import { projectVideoCopy, type Lang } from "../../data/site-copy";
  import { createProjectDemoVideoTracker } from "../../lib/demo-video-analytics";
  import { formatVideoDuration, type DemoVideo } from "../../lib/demo-videos";

  interface Props {
    projectSlug: string;
    videos: DemoVideo[];
    lang?: Lang;
  }

  let { projectSlug, videos, lang = "en" }: Props = $props();

  let ready = $state(false);
  let activeIndex = $state(0);
  let isActivated = $state(false);
  let hasError = $state(false);
  let posterFailed = $state(false);
  let retryButton = $state<HTMLButtonElement | undefined>(undefined);
  let videoElement = $state<HTMLVideoElement | undefined>(undefined);

  const tracker = $derived(createProjectDemoVideoTracker(projectSlug));

  const copy = $derived(projectVideoCopy[lang]);
  const safeIndex = $derived(
    videos.length > 0 ? Math.min(activeIndex, videos.length - 1) : 0,
  );
  const activeVideo = $derived(videos[safeIndex]);
  const formattedDuration = $derived(
    formatVideoDuration(activeVideo?.durationSeconds),
  );
  const activeLanguageLabel = $derived(
    activeVideo ? copy.languages[activeVideo.language] : "",
  );

  onMount(() => {
    ready = true;
  });

  async function activatePlayer() {
    if (!activeVideo) return;
    hasError = false;
    isActivated = true;
    await tick();
    if (!videoElement) return;
    videoElement.focus({ preventScroll: true });
    void videoElement.play().catch(() => {
      // If browser playback policy pauses autoplay after activation, keep native controls ready.
    });
  }

  function selectVideo(index: number) {
    if (index === safeIndex || index < 0 || index >= videos.length) return;
    videoElement?.pause();
    activeIndex = index;
    isActivated = false;
    hasError = false;
    posterFailed = false;
  }

  async function retryPlayback() {
    if (!activeVideo) return;
    hasError = false;
    isActivated = true;
    await tick();
    if (!videoElement) return;
    videoElement.focus({ preventScroll: true });
    void videoElement.play().catch(() => {});
  }

  function handlePlay() {
    if (!activeVideo) return;
    tracker.onPlay(activeVideo.id);
  }

  function handleTimeUpdate(event: Event) {
    if (!activeVideo) return;
    const player = event.currentTarget as HTMLVideoElement;
    tracker.onTimeUpdate(activeVideo.id, player.currentTime, player.duration);
  }

  function handleEnded() {
    if (!activeVideo) return;
    tracker.onEnded(activeVideo.id);
  }

  async function handleVideoError() {
    const ownsFocus = document.activeElement === videoElement;
    hasError = true;
    if (ownsFocus) {
      await tick();
      retryButton?.focus({ preventScroll: true });
    }
  }
</script>

{#if activeVideo}
  <section
    class="border-base-300 bg-base-200 mt-10 rounded-xl border p-5 sm:p-6"
    aria-labelledby="project-walkthrough-heading"
    data-demo-video-section
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 id="project-walkthrough-heading" class="text-lg font-semibold">
        {copy.heading}
      </h2>
      <div class="flex flex-wrap items-center gap-2">
        <span class="badge badge-outline badge-sm">{activeLanguageLabel}</span>
        {#if formattedDuration}
          <span
            class="badge badge-outline badge-sm font-mono"
            data-demo-video-duration
          >
            {formattedDuration}
          </span>
        {/if}
        {#if activeVideo.subtitlesUrl}
          <span
            class="badge badge-outline badge-sm"
            title={copy.captionsTitle}
            data-demo-video-captions-badge
          >
            {copy.captionsBadge}
          </span>
        {/if}
      </div>
    </div>

    <div class="mt-3">
      <h3 class="text-base font-medium" data-demo-video-title>
        {activeVideo.title}
      </h3>
      {#if activeVideo.description}
        <p
          class="text-base-content/75 mt-1 max-w-3xl text-sm leading-relaxed"
          data-demo-video-description
        >
          {activeVideo.description}
        </p>
      {/if}
    </div>

    <div
      class="border-base-300 bg-neutral relative mt-4 w-full overflow-hidden rounded-lg border"
      class:aspect-video={!hasError}
      data-demo-video-frame
    >
      {#if hasError}
        <div
          role="alert"
          class="bg-base-100/95 text-base-content flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
          data-demo-video-fallback
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="text-warning"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p class="text-base font-semibold">{copy.unavailableTitle}</p>
          <p class="text-base-content/75 max-w-md text-sm">
            {copy.unavailableBody}
          </p>
          <button
            type="button"
            class="btn btn-primary btn-sm mt-1"
            bind:this={retryButton}
            onclick={retryPlayback}
          >
            {copy.retry}
          </button>
        </div>
      {:else if !isActivated}
        <button
          type="button"
          class="demo-video__trigger group focus-visible:outline-primary relative flex h-full w-full items-center justify-center overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] disabled:opacity-70"
          aria-label={`${copy.playLabel}: ${activeVideo.title}`}
          data-demo-video-trigger
          disabled={!ready}
          onclick={activatePlayer}
        >
          {#if activeVideo.posterUrl && !posterFailed}
            <img
              src={activeVideo.posterUrl}
              alt=""
              loading="lazy"
              decoding="async"
              class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              onerror={() => {
                posterFailed = true;
              }}
            />
            <span
              class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/15"
              aria-hidden="true"
            ></span>
          {:else}
            <span
              class="from-base-300 via-base-200 to-base-300 pointer-events-none absolute inset-0 bg-gradient-to-br"
              aria-hidden="true"
            ></span>
          {/if}

          <span
            class="bg-primary text-primary-content ring-base-100/40 relative z-10 flex h-16 w-16 items-center justify-center rounded-full shadow-lg ring-4 transition-transform duration-200 group-hover:scale-105 group-focus-visible:scale-105 sm:h-20 sm:w-20"
            data-demo-video-play-icon
            aria-hidden="true"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="currentColor"
              class="translate-x-0.5"
            >
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>

          {#if formattedDuration}
            <span
              class="pointer-events-none absolute right-3 bottom-3 z-10 rounded-md bg-black/75 px-2.5 py-1 font-mono text-xs font-medium text-white"
              aria-hidden="true"
            >
              {formattedDuration}
            </span>
          {/if}
        </button>
      {:else}
        {#key activeVideo.id}
          <video
            bind:this={videoElement}
            src={activeVideo.videoUrl}
            poster={posterFailed ? undefined : activeVideo.posterUrl}
            controls
            playsinline
            preload="metadata"
            aria-label={activeVideo.title}
            class="demo-video__player h-full w-full bg-black object-contain"
            data-demo-video-player
            onplay={handlePlay}
            ontimeupdate={handleTimeUpdate}
            onended={handleEnded}
            onerror={handleVideoError}
          >
            {#if activeVideo.subtitlesUrl}
              <track
                kind="subtitles"
                src={activeVideo.subtitlesUrl}
                srclang={activeVideo.language}
                label={activeLanguageLabel}
              />
            {/if}
          </video>
        {/key}
      {/if}
    </div>

    {#if videos.length > 1}
      <div
        class="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label={copy.videoSwitcherLabel}
        data-demo-video-switcher
      >
        {#each videos as video, index (video.id)}
          {@const itemDuration = formatVideoDuration(video.durationSeconds)}
          <button
            type="button"
            class={`btn btn-sm h-auto min-h-9 py-1.5 text-left ${
              index === safeIndex ? "btn-primary" : "btn-outline"
            }`}
            aria-pressed={index === safeIndex}
            data-demo-video-option={video.id}
            onclick={() => selectVideo(index)}
          >
            <span>{video.title}</span>
            {#if itemDuration}
              <span class="font-mono text-xs opacity-80">{itemDuration}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
  </section>
{/if}
