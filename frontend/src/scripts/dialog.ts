const focusable = "button:not(:disabled), a[href]";

let active:
  | {
      dialog: HTMLElement;
      trigger: HTMLButtonElement;
      background: HTMLElement | null;
      previousInert: boolean;
      previousOverflow: string;
    }
  | undefined;

function closeDialog() {
  if (!active) return;
  const { dialog, trigger, background, previousInert, previousOverflow } =
    active;
  active = undefined;
  dialog.hidden = true;
  if (background) background.inert = previousInert;
  document.body.style.overflow = previousOverflow;
  trigger.focus({ preventScroll: true });
}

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
  if (close && active?.dialog.contains(close)) closeDialog();
});

document.addEventListener(
  "keydown",
  (event) => {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeDialog();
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
