export function createMermaidViewer(
  dialog: HTMLDialogElement,
  buttonTemplate: HTMLTemplateElement,
  signal: AbortSignal,
) {
  const fullscreen = dialog.querySelector<HTMLElement>(
    "[data-diagram-fullscreen]",
  )!;
  const viewport = dialog.querySelector<HTMLElement>(
    "[data-diagram-viewport]",
  )!;
  const surface = dialog.querySelector<HTMLElement>("[data-diagram-surface]")!;
  const closeButton = dialog.querySelector<HTMLButtonElement>(
    "[data-diagram-close]",
  )!;
  const buttons = new WeakMap<HTMLElement, HTMLButtonElement>();
  let current:
    | {
        svg: SVGSVGElement;
        placeholder: HTMLElement;
        button: HTMLButtonElement;
        width: number;
        height: number;
      }
    | undefined;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let fitted = true;
  let wasFullscreen = false;
  let dragged: { id: number; x: number; y: number } | undefined;

  function paint() {
    surface.style.transform = `translate(calc(-50% + ${panX}px), calc(-50% + ${panY}px)) scale(${zoom})`;
  }

  function fit() {
    if (!current) return;
    fitted = true;
    panX = panY = 0;
    zoom = Math.max(
      0.01,
      Math.min(
        (viewport.clientWidth - 32) / current.width,
        (viewport.clientHeight - 32) / current.height,
      ),
    );
    paint();
  }

  function zoomBy(factor: number) {
    fitted = false;
    zoom = Math.max(0.01, Math.min(16, zoom * factor));
    paint();
  }

  const resize = new ResizeObserver(() => {
    if (fitted) fit();
  });

  function open(diagram: HTMLElement, button: HTMLButtonElement) {
    if (current) return;
    const svg = diagram.querySelector<SVGSVGElement>("svg");
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const viewBox = svg.viewBox.baseVal;
    const width = viewBox.width || box.width;
    const height = viewBox.height || box.height;
    if (!width || !height) return;

    const placeholder = document.createElement("span");
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.style.cssText = `display:block;height:${box.height}px`;
    svg.replaceWith(placeholder);
    current = { svg, placeholder, button, width, height };
    surface.style.width = `${width}px`;
    surface.style.height = `${height}px`;
    surface.append(svg);
    dialog.showModal();
    closeButton.focus();
    fit();
    resize.observe(viewport);
    if (document.fullscreenEnabled && fullscreen.requestFullscreen) {
      void fullscreen
        .requestFullscreen()
        .then(() => {
          if (!dialog.open && document.fullscreenElement === fullscreen) {
            return document.exitFullscreen();
          }
        })
        .catch(() => {});
    }
  }

  function stopDragging() {
    const active = dragged;
    dragged = undefined;
    viewport.removeAttribute("data-dragging");
    if (active && viewport.hasPointerCapture(active.id)) {
      viewport.releasePointerCapture(active.id);
    }
  }

  function endDrag(event: PointerEvent) {
    if (dragged?.id === event.pointerId) stopDragging();
  }

  dialog.querySelector("[data-diagram-fit]")!.addEventListener("click", fit);
  dialog
    .querySelector("[data-diagram-zoom-in]")!
    .addEventListener("click", () => zoomBy(1.25));
  dialog
    .querySelector("[data-diagram-zoom-out]")!
    .addEventListener("click", () => zoomBy(0.8));
  dialog
    .querySelector("[data-diagram-reset]")!
    .addEventListener("click", () => {
      fitted = false;
      zoom = 1;
      panX = panY = 0;
      paint();
    });
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", async () => {
    resize.disconnect();
    stopDragging();
    wasFullscreen = false;
    const closed = current;
    current = undefined;
    closed?.placeholder.replaceWith(closed.svg);
    surface.replaceChildren();
    if (document.fullscreenElement === fullscreen) {
      await document.exitFullscreen().catch(() => {});
    }
    if (!current) closed?.button.focus({ preventScroll: true });
  });
  document.addEventListener(
    "fullscreenchange",
    () => {
      if (document.fullscreenElement === fullscreen) {
        wasFullscreen = true;
      } else if (wasFullscreen && dialog.open) {
        dialog.close();
      }
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      resize.disconnect();
      stopDragging();
      if (dialog.open) dialog.close();
    },
    { once: true },
  );

  viewport.addEventListener("pointerdown", (event) => {
    if (dragged || event.button !== 0) return;
    dragged = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
    viewport.setAttribute("data-dragging", "");
  });
  // Keep a canvas pan from starting a browser gesture that consumes the next tap.
  viewport.addEventListener("touchstart", (event) => event.preventDefault(), {
    passive: false,
  });
  viewport.addEventListener("pointermove", (event) => {
    if (dragged?.id !== event.pointerId) return;
    fitted = false;
    panX += event.clientX - dragged.x;
    panY += event.clientY - dragged.y;
    dragged.x = event.clientX;
    dragged.y = event.clientY;
    paint();
  });
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("lostpointercapture", endDrag);
  viewport.addEventListener("keydown", (event) => {
    const x =
      event.key === "ArrowRight" ? -32 : event.key === "ArrowLeft" ? 32 : 0;
    const y =
      event.key === "ArrowDown" ? -32 : event.key === "ArrowUp" ? 32 : 0;
    if (!x && !y) return;
    event.preventDefault();
    fitted = false;
    panX += x;
    panY += y;
    paint();
  });

  return (diagrams: HTMLElement[]) => {
    for (const diagram of diagrams) {
      if (buttons.has(diagram) || !diagram.querySelector("svg")) continue;
      const button = buttonTemplate.content.firstElementChild!.cloneNode(
        true,
      ) as HTMLButtonElement;
      button.addEventListener("click", () => open(diagram, button));
      diagram.before(button);
      buttons.set(diagram, button);
    }
  };
}
