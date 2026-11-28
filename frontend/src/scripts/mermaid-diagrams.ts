const selector = ".prose-portfolio pre.mermaid";
const diagrams = Array.from(document.querySelectorAll<HTMLElement>(selector));
const sourceByDiagram = new WeakMap<HTMLElement, string>();

function currentTheme(): "default" | "dark" {
  return document.documentElement.getAttribute("data-theme") ===
    "portfolio-light"
    ? "default"
    : "dark";
}

async function renderDiagrams() {
  const { default: mermaid } = await import("mermaid");

  for (const diagram of diagrams) {
    const source = sourceByDiagram.get(diagram) ?? diagram.textContent ?? "";
    sourceByDiagram.set(diagram, source);
    diagram.removeAttribute("data-processed");
    diagram.textContent = source;
  }

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: currentTheme(),
  });

  await mermaid.run({ nodes: diagrams, suppressErrors: true });
}

let pendingRender = Promise.resolve();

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
} else if (diagrams.length) {
  startRendering();
}
