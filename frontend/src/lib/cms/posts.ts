import { fetchFromStrapi } from "./strapi";
import { fallbackPosts } from "../../data/fallback-posts";
import type { Lang } from "../../data/site-copy";
import { strapiBlocksToHtml } from "./strapi-blocks-to-html";

export type BlogPost = {
  documentId?: string;
  locale?: Lang;
  isFallback?: boolean;
  title: string;
  slug: string;
  translationKey?: string;
  description: string;
  content?: string;
  tags?: string[];
  publishedAt?: string;
  coverImageUrl?: string;
  readingTime?: number;
  featured?: boolean;
  language?: Lang;
};

type StrapiPostItem = {
  id: number;
  documentId?: string;
  locale?: string | null;
  title: string;
  slug: string;
  translationKey?: string;
  description: string;
  // Strapi v5 "blocks" fields arrive as a JSON array, not a plain string.
  content?: unknown;
  tags?: string[];
  publishedAtCustom?: string;
  publishedAt?: string | null;
  coverImageUrl?: string;
  readingTime?: number;
  featured?: boolean;
  language?: Lang;
};

type StrapiListResponse = {
  data: StrapiPostItem[];
};

function normalizeLocale(value: unknown): Lang | undefined {
  if (value === "en" || value === "pl") return value;
  return undefined;
}

function mapPost(item: StrapiPostItem, locale: Lang): BlogPost {
  return {
    documentId: item.documentId,
    locale,
    isFallback: false,
    title: item.title,
    slug: item.slug,
    translationKey: item.translationKey,
    description: item.description,
    // Convert Strapi v5 block JSON to an HTML string before it leaves this layer.
    content: strapiBlocksToHtml(item.content),
    tags: item.tags ?? [],
    publishedAt: item.publishedAtCustom ?? item.publishedAt ?? undefined,
    coverImageUrl: item.coverImageUrl,
    readingTime: item.readingTime,
    featured: item.featured,
    language: locale,
  };
}

function postKey(post: Pick<BlogPost, "documentId" | "slug">): string {
  const docId = post.documentId?.trim();
  return docId ? `doc:${docId}` : `slug:${post.slug}`;
}

function sortPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const aTime = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bTime = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return (
      (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime)
    );
  });
}

function fallbackForLocale(lang: Lang): BlogPost[] {
  return fallbackPosts.map((post) => ({
    ...post,
    locale: post.language ?? "en",
    isFallback: lang !== (post.language ?? "en"),
  }));
}

async function fetchPostsByLocale(locale: Lang): Promise<BlogPost[]> {
  const result = await fetchFromStrapi<StrapiListResponse>({
    path: "blog-posts",
    query: `?locale=${locale}&fields=*&sort=publishedAtCustom:desc&status=published`,
  });

  const seen = new Set<string>();
  const posts: BlogPost[] = [];

  for (const item of result.data ?? []) {
    // Never expose unpublished drafts through fallback or list endpoints.
    if (item.publishedAt === null) continue;

    // Support both native Strapi 5 `locale` and legacy `language` fixtures.
    const itemLocale =
      normalizeLocale(item.locale) ?? normalizeLocale(item.language);
    if (itemLocale && itemLocale !== locale) continue;
    if (!itemLocale && locale !== "en") continue;

    const mapped = mapPost(item, locale);
    const key = postKey(mapped);
    if (seen.has(key)) continue;
    seen.add(key);
    posts.push(mapped);
  }

  return sortPosts(posts);
}

export async function getPosts(lang: Lang = "en"): Promise<BlogPost[]> {
  return getPostsByLanguage(lang);
}

export async function getPostsByLanguage(lang: Lang): Promise<BlogPost[]> {
  try {
    if (lang === "en") {
      return await fetchPostsByLocale("en");
    }

    const [enPosts, plPosts] = await Promise.all([
      fetchPostsByLocale("en"),
      fetchPostsByLocale("pl"),
    ]);

    const plByDocId = new Map<string, BlogPost>();
    const plByTranslationKey = new Map<string, BlogPost>();
    const plBySlug = new Map<string, BlogPost>();

    for (const plPost of plPosts) {
      if (plPost.documentId?.trim()) {
        plByDocId.set(plPost.documentId.trim(), plPost);
      }
      if (plPost.translationKey?.trim()) {
        plByTranslationKey.set(plPost.translationKey.trim(), plPost);
      }
      plBySlug.set(plPost.slug, plPost);
    }

    const merged: BlogPost[] = [];
    const matchedPlKeys = new Set<string>();

    for (const enPost of enPosts) {
      const docId = enPost.documentId?.trim();
      const translationKey = enPost.translationKey?.trim();
      const plMatch =
        (docId ? plByDocId.get(docId) : undefined) ??
        (translationKey ? plByTranslationKey.get(translationKey) : undefined) ??
        plBySlug.get(enPost.slug);

      if (plMatch) {
        matchedPlKeys.add(postKey(plMatch));
        merged.push({ ...plMatch, isFallback: false });
      } else {
        merged.push({ ...enPost, isFallback: true });
      }
    }

    for (const plPost of plPosts) {
      if (!matchedPlKeys.has(postKey(plPost))) {
        merged.push({ ...plPost, isFallback: false });
      }
    }

    return sortPosts(merged);
  } catch (error) {
    console.warn("Strapi unavailable — using fallback blog post data.", error);
    return fallbackForLocale(lang);
  }
}

export function getBlogPostLocalePaths(
  post: BlogPost,
  enPosts: BlogPost[],
  plPosts: BlogPost[],
): Record<Lang, string> {
  const docId = post.documentId?.trim();
  const translationKey = post.translationKey?.trim();

  const findMatch = (list: BlogPost[]) =>
    list.find(
      (candidate) =>
        (docId && candidate.documentId?.trim() === docId) ||
        (translationKey &&
          candidate.translationKey?.trim() === translationKey) ||
        candidate.slug === post.slug,
    );

  const enMatch = findMatch(enPosts);
  const plMatch = findMatch(plPosts);

  return {
    en: enMatch ? `/blog/${enMatch.slug}` : "/blog",
    pl: plMatch ? `/blog/${plMatch.slug}` : "/blog",
  };
}
