import { openDialog } from "./dialog";

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const trigger = event.target.closest<HTMLButtonElement>(
    "button[data-cv-trigger]",
  );
  const dialog = document.getElementById("cv-dialog");
  if (trigger && dialog) openDialog(dialog, trigger);
});
