import { openDialog } from "./dialog";

const dialog = document.getElementById("cv-dialog");

if (dialog) {
  document
    .querySelectorAll<HTMLButtonElement>("[data-cv-trigger]")
    .forEach((trigger) => {
      trigger.addEventListener("click", () => openDialog(dialog, trigger));
    });
}
