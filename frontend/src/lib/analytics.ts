export function trackAnalyticsEvent(
  name: string,
  data: Record<string, string>,
) {
  try {
    void Promise.resolve(window.umami?.track(name, data)).catch(() => {});
  } catch {
    // A tracker error must leave the browser's default action and media playback intact.
  }
}
