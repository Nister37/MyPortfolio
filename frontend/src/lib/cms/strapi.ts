export const STRAPI_URL = import.meta.env.STRAPI_URL ?? "http://localhost:1337";
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN as string | undefined;

type FetchOptions = {
  path: string;
  query?: string;
};

export async function fetchFromStrapi<T>({
  path,
  query = "",
}: FetchOptions): Promise<T> {
  const url = `${STRAPI_URL}/api/${path}${query}`;

  const response = await fetch(url, {
    headers: STRAPI_API_TOKEN
      ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` }
      : {},
  });

  if (!response.ok) {
    throw new Error(
      `Strapi request failed: ${response.status} ${response.statusText} — ${url}`,
    );
  }

  return response.json() as Promise<T>;
}

function httpUrl(value: unknown, base?: string): string | undefined {
  if (typeof value !== "string" || !value.trim()) return;
  const url = URL.parse(value, base);
  if (url && (url.protocol === "https:" || url.protocol === "http:")) {
    return url.href;
  }
}

export function resolveStrapiMediaUrl(value: unknown): string | undefined {
  return httpUrl(value, STRAPI_URL);
}

export function resolveExternalUrl(value: unknown): string | undefined {
  return httpUrl(value);
}
