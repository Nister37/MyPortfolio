import DOMPurify from "isomorphic-dompurify";

export function sanitizeRichText(content?: string): string {
  if (!content?.trim()) return "";

  // RETURN_DOM yields the sanitized document body.
  const body = DOMPurify.sanitize(content, {
    RETURN_DOM: true,
    USE_PROFILES: { html: true },
  }) as HTMLElement;
  return body.textContent?.trim() || body.querySelector("img[src]")
    ? body.innerHTML
    : "";
}
