import {
  fetchFromStrapi,
  resolveExternalUrl,
  StrapiRequestError,
} from "./strapi";
import { fallbackProjects } from "../../data/fallback-projects";
import type { Lang } from "../../data/site-copy";
import { normalizeDemoVideos, type DemoVideo } from "../demo-videos";
import {
  normalizeRepositoryLinks,
  type RepositoryLink,
} from "../repository-links";
import { strapiBlocksToHtml } from "./strapi-blocks-to-html";

export type DevelopmentStatus = "completed" | "in-progress";

export type Project = {
  documentId?: string;
  locale?: Lang;
  isFallback?: boolean;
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
  demoVideos: DemoVideo[];
  liveUrl?: string;
  coverImageUrl?: string;
  featured?: boolean;
  developmentStatus?: DevelopmentStatus;
  order?: number;
};

type StrapiProjectItem = {
  id: number;
  documentId?: string;
  locale?: string | null;
  publishedAt?: string | null;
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
  demoVideos?: unknown;
  liveUrl?: string;
  coverImageUrl?: string;
  featured?: boolean;
  developmentStatus?: unknown;
  order?: number;
};

type StrapiListResponse = {
  data: StrapiProjectItem[];
};

function normalizeLocale(value: unknown): Lang | undefined {
  if (value === "en" || value === "pl") return value;
  return undefined;
}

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

function mapProject(item: StrapiProjectItem, locale: Lang): Project {
  return {
    documentId: item.documentId,
    locale,
    isFallback: false,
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
    demoVideos: normalizeDemoVideos(item.demoVideos),
    liveUrl: resolveExternalUrl(item.liveUrl),
    coverImageUrl: item.coverImageUrl,
    featured: item.featured,
    developmentStatus:
      item.developmentStatus === "in-progress" ||
      item.developmentStatus === "completed"
        ? item.developmentStatus
        : undefined,
    order: item.order,
  };
}

function projectKey(project: Pick<Project, "documentId" | "slug">): string {
  const docId = project.documentId?.trim();
  return docId ? `doc:${docId}` : `slug:${project.slug}`;
}

function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const aOrder =
      typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
    const bOrder =
      typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
    return aOrder - bOrder;
  });
}

function fallbackForLocale(lang: Lang): Project[] {
  return fallbackProjects.map(({ githubUrl, ...project }): Project => ({
    ...project,
    locale: "en",
    isFallback: lang !== "en",
    repositories: repositoryLinks(undefined, githubUrl),
    demoVideos: [],
  }));
}

async function fetchProjectsListWithPopulateFallback(
  path: string,
  baseQuery: string,
): Promise<StrapiListResponse> {
  // Progressive fallback keeps frontend builds compatible with older Strapi schemas
  // that do not yet expose demoVideos or repositories.
  const populateVariants = [
    "&populate[0]=repositories&populate[1]=demoVideos",
    "&populate=repositories",
    "",
  ];

  let lastError: unknown;
  for (let i = 0; i < populateVariants.length; i += 1) {
    const suffix = populateVariants[i];
    try {
      return await fetchFromStrapi<StrapiListResponse>({
        path,
        query: baseQuery + suffix,
      });
    } catch (error) {
      lastError = error;
      const isUnknownPopulate =
        error instanceof StrapiRequestError &&
        error.status === 400 &&
        error.details?.param === "populate" &&
        (error.details.key === "demoVideos" ||
          error.details.key === "repositories");
      if (!isUnknownPopulate || i === populateVariants.length - 1) {
        throw error;
      }
    }
  }

  throw lastError;
}

async function fetchProjectsByLocale(locale: Lang): Promise<Project[]> {
  const path = "projects";
  const baseQuery = `?locale=${locale}&sort=order:asc&status=published`;

  const result = await fetchProjectsListWithPopulateFallback(path, baseQuery);

  const seen = new Set<string>();
  const projects: Project[] = [];

  for (const item of result.data ?? []) {
    // Never expose unpublished drafts even if an upstream response includes them.
    if (item.publishedAt === null) continue;

    // Guard against legacy or mock endpoints that ignore ?locale= filtering.
    const itemLocale = normalizeLocale(item.locale);
    if (itemLocale && itemLocale !== locale) continue;
    // Unlocalized Strapi responses return locale=null; treat them as English only.
    if (!itemLocale && locale !== "en") continue;

    const mapped = mapProject(item, locale);
    const key = projectKey(mapped);
    if (seen.has(key)) continue;
    seen.add(key);
    projects.push(mapped);
  }

  return sortProjects(projects);
}

export async function getProjects(lang: Lang = "en"): Promise<Project[]> {
  try {
    if (lang === "en") {
      const enProjects = await fetchProjectsByLocale("en");
      if (enProjects.length === 0) {
        console.warn(
          "Strapi returned no published English projects — using fallback project data.",
        );
        return fallbackForLocale("en");
      }
      return enProjects;
    }

    const [enProjects, plProjects] = await Promise.all([
      fetchProjectsByLocale("en"),
      fetchProjectsByLocale("pl"),
    ]);

    if (enProjects.length === 0 && plProjects.length === 0) {
      console.warn(
        "Strapi returned no published projects — using fallback project data.",
      );
      return fallbackForLocale(lang);
    }

    const plByDocId = new Map<string, Project>();
    const plBySlug = new Map<string, Project>();
    for (const plProject of plProjects) {
      if (plProject.documentId?.trim()) {
        plByDocId.set(plProject.documentId.trim(), plProject);
      }
      plBySlug.set(plProject.slug, plProject);
    }

    const merged: Project[] = [];
    const matchedPlKeys = new Set<string>();

    for (const enProject of enProjects) {
      const docId = enProject.documentId?.trim();
      const plMatch =
        (docId ? plByDocId.get(docId) : undefined) ??
        plBySlug.get(enProject.slug);

      if (plMatch) {
        matchedPlKeys.add(projectKey(plMatch));
        merged.push({ ...plMatch, isFallback: false });
      } else {
        merged.push({ ...enProject, isFallback: true });
      }
    }

    for (const plProject of plProjects) {
      if (!matchedPlKeys.has(projectKey(plProject))) {
        merged.push({ ...plProject, isFallback: false });
      }
    }

    return sortProjects(merged);
  } catch (error) {
    console.warn("Strapi unavailable — using fallback project data.", error);
    return fallbackForLocale(lang);
  }
}

export async function getFeaturedProjects(
  lang: Lang = "en",
): Promise<Project[]> {
  const all = await getProjects(lang);
  return all.filter((project) => project.featured);
}

export function getProjectLocalePaths(
  project: Project,
  enProjects: Project[],
  plProjects: Project[],
): Record<Lang, string> {
  const docId = project.documentId?.trim();
  const findMatch = (list: Project[]) =>
    list.find(
      (candidate) =>
        (docId && candidate.documentId?.trim() === docId) ||
        candidate.slug === project.slug,
    );

  const enMatch = findMatch(enProjects);
  const plMatch = findMatch(plProjects);

  return {
    en: enMatch ? `/projects/${enMatch.slug}` : "/projects",
    pl: plMatch ? `/projects/${plMatch.slug}` : "/projects",
  };
}
