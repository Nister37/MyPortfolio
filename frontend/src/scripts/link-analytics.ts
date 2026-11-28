// Umami's automatic anchor handler waits for tracking before navigating.
// Keep navigation native and send the same events through its tracking API.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;

  const link = event.target.closest<HTMLAnchorElement>(
    "a[data-analytics-event]",
  );
  const name = link?.dataset.analyticsEvent;
  if (!link || !name) return;

  const { analyticsProject, analyticsLanguage, analyticsRepository } =
    link.dataset;
  trackAnalyticsEvent(name, {
    ...(analyticsProject && { project: analyticsProject }),
    ...(analyticsLanguage && { language: analyticsLanguage }),
    ...(analyticsRepository && { repository: analyticsRepository }),
  });
});
export function trackAnalyticsEvent(
  name: string,
  data: Record<string, string>,
) {
  try {
    void Promise.resolve(window.umami?.track(name, data)).catch(() => {});
  } catch {
    // A tracker error must leave the browser's default action intact.
  }
}
