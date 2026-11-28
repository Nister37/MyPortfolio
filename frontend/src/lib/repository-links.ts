export type RepositoryLink = {
  name: string;
  url: string;
  description?: string;
};

const githubRepository =
  /^https:\/\/github\.com\/[A-Za-z0-9-]+\/(?!\.{1,2}\/?$)[A-Za-z0-9_.-]+\/?$/;

export function normalizeRepositoryLinks(value: unknown): RepositoryLink[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== "object") return [];
    const { name, url, description } = entry as Record<string, unknown>;
    if (typeof name !== "string" || !name.trim() || typeof url !== "string") {
      return [];
    }
    const href = url.trim();
    if (!githubRepository.test(href)) return [];
    return [
      {
        name: name.trim(),
        url: href,
        description:
          typeof description === "string"
            ? description.trim() || undefined
            : undefined,
      },
    ];
  });
}
