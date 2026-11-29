import { trackAnalyticsEvent } from "../lib/analytics";

// Record the click before Astro handles same-origin navigation.
document.addEventListener(
  "click",
  (event) => {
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
  },
  { capture: true },
);

export { trackAnalyticsEvent };
