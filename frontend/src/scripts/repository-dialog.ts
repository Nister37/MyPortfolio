import { normalizeRepositoryLinks } from "../lib/repository-links";
import { openDialog } from "./dialog";
import { trackAnalyticsEvent } from "./link-analytics";
import { onPortfolioPage } from "./portfolio-page";

onPortfolioPage((signal) => {
  const dialog = document.getElementById("project-repositories-dialog");
  const list = dialog?.querySelector("[data-repository-list]");
  const template = dialog?.querySelector<HTMLTemplateElement>("template");

  if (dialog && list && template) {
    document.addEventListener(
      "click",
      (event) => {
        if (event.defaultPrevented || !(event.target instanceof Element))
          return;
        const trigger = event.target.closest<HTMLButtonElement>(
          "button[data-project-repositories]",
        );
        const project = trigger?.dataset.project;
        if (!trigger || !project || !dialog.hidden) return;

        let data: unknown;
        try {
          data = JSON.parse(trigger.dataset.projectRepositories ?? "");
        } catch {
          return;
        }
        const repositories = normalizeRepositoryLinks(data);
        if (repositories.length < 2) return;

        list.replaceChildren(
          ...repositories.map((repository) => {
            const link = template.content.firstElementChild!.cloneNode(
              true,
            ) as HTMLAnchorElement;
            const name = link.querySelector("[data-repository-name]")!;
            const description = link.querySelector<HTMLElement>(
              "[data-repository-description]",
            )!;
            link.href = repository.url;
            link.dataset.analyticsProject = project;
            link.dataset.analyticsRepository = repository.name;
            name.textContent = repository.name;
            if (repository.description) {
              description.textContent = repository.description;
              description.hidden = false;
            }
            return link;
          }),
        );
        if (openDialog(dialog, trigger)) {
          trackAnalyticsEvent("github-repositories-open", { project });
        }
      },
      { signal },
    );
  }
});
