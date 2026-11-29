import type { Lang } from "../data/site-copy";

const projectTypes = {
  hackathon: { en: "Hackathon project", pl: "Projekt hackathonowy" },
  personal: { en: "Personal project", pl: "Projekt własny" },
  academic: { en: "Academic project", pl: "Projekt akademicki" },
} as const;

export function getProjectTypeLabel(
  project: { slug: string; categories: readonly string[] },
  lang: Lang,
) {
  const categories = new Set(
    project.categories.map((category) => category.trim().toLowerCase()),
  );
  for (const labels of Object.values(projectTypes)) {
    if (
      Object.values(labels).some((label) => categories.has(label.toLowerCase()))
    ) {
      return labels[lang];
    }
  }
  // Older published data predates project-type categories.
  return project.slug === "servicepulse" || categories.has("projekt osobisty")
    ? projectTypes.personal[lang]
    : projectTypes.academic[lang];
}
