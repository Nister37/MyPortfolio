/** Set up DOM effects after each Astro navigation and release outgoing nodes. */
export function onPortfolioPage(setup: (signal: AbortSignal) => void) {
  document.addEventListener("astro:page-load", () => {
    const lifecycle = new AbortController();
    document.addEventListener("astro:before-swap", () => lifecycle.abort(), {
      once: true,
    });
    setup(lifecycle.signal);
  });
}
