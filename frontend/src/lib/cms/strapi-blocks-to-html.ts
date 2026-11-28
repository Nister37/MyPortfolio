import { resolveStrapiMediaUrl } from "./strapi";

type StrapiNode = Record<string, unknown> & { type: string };

const marks = {
  code: "code",
  bold: "strong",
  italic: "em",
  underline: "u",
  strikethrough: "s",
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNode(value: unknown): value is StrapiNode {
  return isRecord(value) && typeof value.type === "string";
}

function nodes(value: unknown): StrapiNode[] {
  return Array.isArray(value) ? value.filter(isNode) : [];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function linkHref(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return;
  const url = URL.parse(value, "https://example.invalid/");
  if (url && ["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) {
    return value.trim();
  }
}

function renderInline(node: StrapiNode): string {
  if (node.type === "link") {
    // Strapi links contain text nodes. Ignore recursive links in malformed data.
    const text = nodes(node.children).map(renderText).join("");
    const href = linkHref(node.url);
    return href && text.trim()
      ? `<a href="${escapeHtml(href)}">${text}</a>`
      : text;
  }

  return renderText(node);
}

function renderText(node: StrapiNode): string {
  let html = escapeHtml(textValue(node));
  if (!html.trim()) return html;
  for (const [mark, tag] of Object.entries(marks)) {
    if (node[mark] === true) html = `<${tag}>${html}</${tag}>`;
  }
  return html;
}

function textValue(node: StrapiNode): string {
  return node.type === "text" && typeof node.text === "string" ? node.text : "";
}

function renderList(list: StrapiNode, depth: number): string {
  if (depth === 0) return "";
  const tag = list.format === "ordered" ? "ol" : "ul";
  const items: string[] = [];
  for (const node of nodes(list.children)) {
    if (node.type === "list-item") {
      const content = nodes(node.children)
        .map((child) =>
          child.type === "list"
            ? renderList(child, depth - 1)
            : renderInline(child),
        )
        .join("");
      if (content.trim()) items.push(content);
    } else if (node.type === "list") {
      // The editor may emit a nested list as a sibling of its owning item.
      const nested = renderList(node, depth - 1);
      if (nested && items.length) items[items.length - 1] += nested;
      else if (nested) items.push(nested);
    }
  }
  if (!items.length) return "";
  return `<${tag}>${items.map((item) => `<li>${item}</li>`).join("")}</${tag}>`;
}

function renderCode(block: StrapiNode): string {
  const source = nodes(block.children)
    .map((node) =>
      node.type === "link"
        ? nodes(node.children).map(textValue).join("")
        : textValue(node),
    )
    .join("");
  if (!source.trim()) return "";

  const language = typeof block.language === "string" ? block.language : "";
  const [directive, ...lines] = source.split(/\r?\n/);
  if (
    language.toLowerCase() === "mermaid" ||
    directive.toLowerCase().trim() === "mermaid"
  ) {
    const diagram =
      language.toLowerCase() === "mermaid" ? source : lines.join("\n");
    return `<pre class="mermaid">${escapeHtml(diagram)}</pre>`;
  }

  const className = language ? ` class="language-${escapeHtml(language)}"` : "";
  return `<pre><code${className}>${escapeHtml(source)}</code></pre>`;
}

function renderImage(image: unknown): string {
  if (!isRecord(image)) return "";
  const src = resolveStrapiMediaUrl(image.url);
  if (!src) return "";
  const alt =
    typeof image.alternativeText === "string" ? image.alternativeText : "";
  const { width, height } = image;
  const dimension = (value: unknown) =>
    typeof value === "number" && Number.isSafeInteger(value) && value > 0;
  const size =
    dimension(width) && dimension(height)
      ? ` width="${width}" height="${height}"`
      : "";
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${size} loading="lazy" />`;
}

function renderBlock(block: StrapiNode): string {
  switch (block.type) {
    case "list":
      return renderList(block, 32);
    case "code":
      return renderCode(block);
    case "image":
      return renderImage(block.image);
    case "paragraph":
    case "heading":
    case "quote": {
      const text = nodes(block.children).map(renderInline).join("");
      if (!text.trim()) return "";
      const tag =
        block.type === "heading" &&
        typeof block.level === "number" &&
        [1, 2, 3, 4, 5, 6].includes(block.level)
          ? `h${block.level}`
          : block.type === "quote"
            ? "blockquote"
            : "p";
      return `<${tag}>${text}</${tag}>`;
    }
    default:
      return "";
  }
}

/** Normalizes Strapi 5 Blocks and legacy text/HTML for the shared sanitizer. */
export function strapiBlocksToHtml(content: unknown): string {
  if (typeof content === "string") return content.trim();
  return nodes(content).map(renderBlock).filter(Boolean).join("\n");
}
