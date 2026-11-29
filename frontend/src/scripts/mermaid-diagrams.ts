import { onPortfolioPage } from "./portfolio-page";

onPortfolioPage((signal) => {
  const selector = ".prose-portfolio pre.mermaid";
  const diagrams = Array.from(document.querySelectorAll<HTMLElement>(selector));
  const sourceByDiagram = new WeakMap<HTMLElement, string>();
  let addViewerControls: ((diagrams: HTMLElement[]) => void) | undefined;

  function currentTheme(): "default" | "dark" {
    return document.documentElement.getAttribute("data-theme") ===
      "portfolio-light"
      ? "default"
      : "dark";
  }

  async function renderDiagrams() {
    if (signal.aborted) return;
    const { default: mermaid } = await import("mermaid");
    if (signal.aborted) return;
    const theme = currentTheme();
    if (renderedTheme === theme) return;

    for (const diagram of diagrams) {
      const source = sourceByDiagram.get(diagram) ?? diagram.textContent ?? "";
      sourceByDiagram.set(diagram, source);
      diagram.removeAttribute("data-processed");
      diagram.textContent = source;
    }

    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme,
    });

    await mermaid.run({ nodes: diagrams, suppressErrors: true });
    if (signal.aborted) return;
    renderedTheme = theme;
    const viewer = document.querySelector<HTMLDialogElement>(
      "[data-mermaid-viewer]",
    );
    const template = document.querySelector<HTMLTemplateElement>(
      "[data-mermaid-expand-template]",
    );
    if (viewer && template) {
      if (!addViewerControls) {
        const { createMermaidViewer } = await import("./mermaid-viewer");
        if (signal.aborted) return;
        addViewerControls = createMermaidViewer(viewer, template, signal);
      }
      addViewerControls(diagrams);
    }
  }

  let pendingRender = Promise.resolve();
  let renderedTheme: "default" | "dark" | undefined;

  function queueRender() {
    pendingRender = pendingRender
      .then(renderDiagrams)
      .catch((error) =>
        console.error("Unable to render Mermaid diagram.", error),
      );
  }

  function startRendering() {
    queueRender();
    const themeObserver = new MutationObserver(queueRender);
    themeObserver.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    signal.addEventListener("abort", () => themeObserver.disconnect(), {
      once: true,
    });
  }

  if (diagrams.length && "IntersectionObserver" in window) {
    const viewportObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        viewportObserver.disconnect();
        startRendering();
      },
      { rootMargin: "400px 0px" },
    );
    diagrams.forEach((diagram) => viewportObserver.observe(diagram));
    signal.addEventListener("abort", () => viewportObserver.disconnect(), {
      once: true,
    });
  } else if (diagrams.length) {
    startRendering();
  }
});
