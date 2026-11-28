import {
  fetchFromStrapi,
  resolveExternalUrl,
  StrapiRequestError,
} from "./strapi";
import { fallbackProjects } from "../../data/fallback-projects";
import {
  normalizeRepositoryLinks,
  type RepositoryLink,
} from "../repository-links";
import { strapiBlocksToHtml } from "./strapi-blocks-to-html";

export type Project = {
  title: string;
  slug: string;
  summary: string;
  categories: string[];
  stack: string[];
  highlights: string[];
  tags?: string[];
  readingTime?: number;
  problem?: string;
  myRole?: string;
  architecture?: string;
  hardestProblem?: string;
  lessonsLearned?: string;
  repositories: RepositoryLink[];
  liveUrl?: string;
  coverImageUrl?: string;
  featured?: boolean;
  order?: number;
};

type StrapiProjectItem = {
  id: number;
  documentId?: string;
  title: string;
  slug: string;
  summary: string;
  categories?: string[];
  stack?: string[];
  highlights?: string[];
  tags?: string[];
  readingTime?: number;
  problem?: unknown;
  myRole?: unknown;
  architecture?: unknown;
  hardestProblem?: unknown;
  lessonsLearned?: unknown;
  githubUrl?: string;
  repositories?: unknown;
  liveUrl?: string;
  coverImageUrl?: string;
  featured?: boolean;
  order?: number;
};

type StrapiListResponse = {
  data: StrapiProjectItem[];
};

function repositoryLinks(
  repositories: unknown,
  legacy: unknown,
): RepositoryLink[] {
  const links = normalizeRepositoryLinks(repositories);
  if (links.length) return links;

  const url = resolveExternalUrl(legacy);
  if (!url) return [];
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  return [{ name: parts.at(-1)?.replace(/\.git$/i, "") || "GitHub", url }];
}

const fallback = fallbackProjects.map(({ githubUrl, ...project }): Project => ({
  ...project,
  repositories: repositoryLinks(undefined, githubUrl),
}));

async function fetchProjects() {
  const path = "projects";
  const query = "?sort=order:asc&status=published";
  try {
    return await fetchFromStrapi<StrapiListResponse>({
      path,
      query: query + "&populate=repositories",
    });
  } catch (error) {
    // The previous Strapi schema rejects unknown populate fields.
    if (
      error instanceof StrapiRequestError &&
      error.status === 400 &&
      error.details?.key === "repositories" &&
      error.details.param === "populate"
    ) {
      return fetchFromStrapi<StrapiListResponse>({ path, query });
    }
    throw error;
  }
}

export async function getProjects(): Promise<Project[]> {
  try {
    const result = await fetchProjects();

    // Use fallback when Strapi returns no projects — avoids showing an empty
    // page while the CMS is seeded or reset between environments.
    if (result.data.length === 0) {
      console.warn(
        "Strapi returned no projects — using fallback project data.",
      );
      return fallback;
    }

    return result.data.map((item) => ({
      title: item.title,
      slug: item.slug,
      summary: item.summary,
      categories: item.categories ?? [],
      stack: item.stack ?? [],
      highlights: item.highlights ?? [],
      tags: item.tags,
      readingTime: item.readingTime,
      problem: strapiBlocksToHtml(item.problem),
      myRole: strapiBlocksToHtml(item.myRole),
      architecture: strapiBlocksToHtml(item.architecture),
      hardestProblem: strapiBlocksToHtml(item.hardestProblem),
      lessonsLearned: strapiBlocksToHtml(item.lessonsLearned),
      repositories: repositoryLinks(item.repositories, item.githubUrl),
      liveUrl: resolveExternalUrl(item.liveUrl),
      coverImageUrl: item.coverImageUrl,
      featured: item.featured,
      order: item.order,
    }));
  } catch (error) {
    console.warn("Strapi unavailable — using fallback project data.", error);
    return fallback;
  }
}

export async function getFeaturedProjects(): Promise<Project[]> {
  const all = await getProjects();
  return all.filter((project) => project.featured);
}
