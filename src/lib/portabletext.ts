import type {
  PortableTextBlock,
  PortableTextSpan,
  ArbitraryTypedObject,
} from "@portabletext/types";

import type { SanityImage } from "./sanity/types";

/**
 * Petit renderer Portable Text maison — volontairement minimal : le besoin
 * éditorial du site se limite aux paragraphes, titres, listes, citations,
 * liens, emphases et images. Pas de dépendance externe pour ça.
 *
 * Le texte des spans est toujours échappé avant d'être ré-injecté en HTML —
 * on ne fait jamais confiance à du HTML brut venant du CMS : Portable Text
 * est une structure JSON, la génération de balises est entièrement la nôtre.
 */

interface ImageBlock extends ArbitraryTypedObject {
  _type: "imageWithAlt";
  asset: SanityImage["asset"];
  alt: string;
  hotspot?: SanityImage["hotspot"];
}

export type ParagraphItem = {
  kind: "block";
  tag: "p" | "h2" | "h3" | "h4" | "blockquote";
  html: string;
  key: string;
};
export type ListItem = {
  kind: "list";
  style: "bullet" | "number";
  items: { html: string; key: string }[];
  key: string;
};
export type ImageItem = { kind: "image"; image: SanityImage; key: string };

export type RenderItem = ParagraphItem | ListItem | ImageItem;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const MARK_TAGS: Record<string, string> = {
  strong: "strong",
  em: "em",
  underline: "u",
  "strike-through": "s",
  code: "code",
};

function renderChildren(block: PortableTextBlock): string {
  const markDefs = block.markDefs ?? [];
  const children = (block.children ?? []) as PortableTextSpan[];

  return children
    .map((span) => {
      let html = escapeHtml(span.text ?? "");
      const marks = span.marks ?? [];

      for (const mark of marks) {
        const linkDef = markDefs.find((def) => def._key === mark && def._type === "link") as
          { href?: string } | undefined;

        if (linkDef) {
          const href = escapeHtml(linkDef.href ?? "#");
          const external = /^https?:\/\//.test(linkDef.href ?? "");
          html = external
            ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${html}</a>`
            : `<a href="${href}">${html}</a>`;
          continue;
        }

        const tag = MARK_TAGS[mark];
        if (tag) html = `<${tag}>${html}</${tag}>`;
      }

      return html;
    })
    .join("");
}

const HEADING_TAGS: Record<string, ParagraphItem["tag"]> = {
  h2: "h2",
  h3: "h3",
  h4: "h4",
  blockquote: "blockquote",
};

/** Regroupe une liste de blocs Portable Text en éléments prêts à rendre (fusionne les listItem consécutifs). */
export function groupPortableTextBlocks(
  blocks: (PortableTextBlock | ImageBlock)[] = [],
): RenderItem[] {
  const items: RenderItem[] = [];

  for (const block of blocks) {
    if (block._type === "imageWithAlt") {
      const img = block as ImageBlock;
      items.push({
        kind: "image",
        image: { asset: img.asset, alt: img.alt, hotspot: img.hotspot },
        key: img._key ?? "",
      });
      continue;
    }

    const textBlock = block as PortableTextBlock;

    if (textBlock.listItem) {
      const style = textBlock.listItem === "number" ? "number" : "bullet";
      const last = items[items.length - 1];
      const entry = { html: renderChildren(textBlock), key: textBlock._key ?? "" };

      if (last?.kind === "list" && last.style === style) {
        last.items.push(entry);
      } else {
        items.push({ kind: "list", style, items: [entry], key: textBlock._key ?? "" });
      }
      continue;
    }

    const tag = HEADING_TAGS[textBlock.style ?? "normal"] ?? "p";
    items.push({ kind: "block", tag, html: renderChildren(textBlock), key: textBlock._key ?? "" });
  }

  return items;
}
