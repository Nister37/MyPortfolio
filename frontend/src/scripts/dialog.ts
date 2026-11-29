const focusable = "button:not(:disabled), a[href]";

let active:
  | {
      dialog: HTMLElement;
      trigger: HTMLButtonElement;
      background: HTMLElement | null;
      previousInert: boolean;
      previousOverflow: string;
      closing?: boolean;
    }
  | undefined;

async function closeDialog(immediately = false) {
  if (!active || (active.closing && !immediately)) return;
  const current = active;
  const { dialog, trigger, background, previousInert, previousOverflow } =
    current;
  if (!immediately && dialog.classList.contains("site-dialog--reverse-exit")) {
    const transitions = dialog
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          (animation.animationName === "dialog-fade-in" ||
            animation.animationName === "dialog-panel-in"),
      );
    if (transitions.length) {
      current.closing = true;
      for (const animation of transitions) animation.reverse();
      await Promise.allSettled(
        transitions.map((animation) => animation.finished),
      );
    }
  }
  if (active !== current) return;
  active = undefined;
  dialog.hidden = true;
  if (background) background.inert = previousInert;
  document.body.style.overflow = previousOverflow;
  if (!immediately && trigger.isConnected)
    trigger.focus({ preventScroll: true });
}

document.addEventListener("astro:before-swap", () => void closeDialog(true));

export function openDialog(dialog: HTMLElement, trigger: HTMLButtonElement) {
  if (active) return false;

  const background = document.querySelector<HTMLElement>(".site-frame");
  active = {
    dialog,
    trigger,
    background,
    previousInert: background?.inert ?? false,
    previousOverflow: document.body.style.overflow,
  };
  dialog.hidden = false;
  if (background) background.inert = true;
  document.body.style.overflow = "hidden";
  dialog.querySelector<HTMLElement>(focusable)?.focus({ preventScroll: true });
  return true;
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const close = event.target.closest("[data-dialog-close]");
  if (close && active?.dialog.contains(close)) void closeDialog();
});

document.addEventListener(
  "keydown",
  (event) => {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      void closeDialog();
      return;
    }
    if (event.key !== "Tab") return;

    const { dialog } = active;
    const controls = Array.from(
      dialog.querySelectorAll<HTMLElement>(focusable),
    ).filter((element) => !element.closest("[hidden]"));
    const first = controls[0];
    const last = controls.at(-1);
    const endpoint = event.shiftKey ? first : last;
    if (
      !dialog.contains(document.activeElement) ||
      document.activeElement === endpoint
    ) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  },
  { capture: true },
);
