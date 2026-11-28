const overlay = document.getElementById("cv-dialog");

if (overlay) {
  const controls = Array.from(
    overlay.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]"),
  );
  const first = controls[0];
  const last = controls.at(-1);
  let trigger: HTMLElement | undefined;

  const open = (button: HTMLButtonElement) => {
    trigger = button;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    first?.focus({ preventScroll: true });
  };

  const close = () => {
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    trigger?.focus({ preventScroll: true });
  };

  document
    .querySelectorAll<HTMLButtonElement>("[data-cv-trigger]")
    .forEach((btn) => {
      btn.addEventListener("click", () => open(btn));
    });

  overlay.querySelectorAll<HTMLElement>("[data-cv-close]").forEach((el) => {
    el.addEventListener("click", close);
  });

  document.addEventListener("keydown", (event) => {
    if (overlay.hidden) return;
    if (event.key === "Escape") close();
    if (event.key !== "Tab" || !first || !last) return;

    const active = document.activeElement;
    const endpoint = event.shiftKey ? first : last;
    if (!overlay.contains(active) || active === endpoint) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
    }
  });
}
