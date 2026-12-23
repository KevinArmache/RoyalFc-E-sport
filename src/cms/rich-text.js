// Texte mis en forme (articles) : document JSON de l'éditeur Tiptap. Seuls les éléments listés ici
// sont gardés à l'enregistrement : aucun HTML n'entre dans la base ni dans une page.

import { isSafeLink } from "@/cms/links";

export const EMPTY_DOCUMENT = { type: "doc", content: [] };

const MAX_SIZE = 200_000;
const MAX_DEPTH = 12;

const BLOCKS = ["paragraph", "heading", "bulletList", "orderedList", "listItem", "blockquote", "horizontalRule", "image"];
const MARKS = ["bold", "italic", "underline", "strike", "link"];

// Images : uniquement celles de la médiathèque (Vercel Blob).
export const isBlobUrl = (url) =>
  typeof url === "string" && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s"'<>]+$/i.test(url);

function cleanMarks(marks) {
  if (!Array.isArray(marks)) return [];
  return marks.flatMap(({ type, attrs } = {}) => {
    if (!MARKS.includes(type)) return [];
    if (type !== "link") return [{ type }];
    return typeof attrs?.href === "string" && isSafeLink(attrs.href) ? [{ type, attrs: { href: attrs.href } }] : [];
  });
}

function cleanNode(node, depth) {
  if (!node || typeof node !== "object" || depth > MAX_DEPTH) return [];
  const { type, attrs } = node;

  if (type === "text") {
    if (typeof node.text !== "string" || !node.text) return [];
    const marks = cleanMarks(node.marks);
    return [{ type, text: node.text, ...(marks.length > 0 && { marks }) }];
  }
  if (type === "hardBreak" || type === "horizontalRule") return [{ type }];
  if (type === "image") {
    const { mediaId, src, alt, width, height } = attrs ?? {};
    if (typeof mediaId !== "string" || mediaId.length > 64 || !isBlobUrl(src)) return [];
    const size = (value) => (Number.isInteger(value) && value > 0 && value < 20_000 ? value : null);
    return [{
      type,
      attrs: { mediaId, src, alt: String(alt ?? "").slice(0, 200), width: size(width), height: size(height) },
    }];
  }
  if (!BLOCKS.includes(type)) return [];

  const content = Array.isArray(node.content) ? node.content.flatMap((child) => cleanNode(child, depth + 1)) : [];
  return [{
    type,
    // Le titre de l'article est déjà le h1 de la page.
    ...(type === "heading" && { attrs: { level: attrs?.level === 3 ? 3 : 2 } }),
    ...(content.length > 0 && { content }),
  }];
}

// Document nettoyé, ou null s'il est illisible ou trop long.
export function cleanDocument(value) {
  if (!value || typeof value !== "object" || (value.type !== undefined && value.type !== "doc")) return null;
  if (JSON.stringify(value).length > MAX_SIZE) return null;
  const nodes = Array.isArray(value.content) ? value.content : [];
  return { type: "doc", content: nodes.flatMap((node) => cleanNode(node, 0)) };
}

export function documentMediaIds(document) {
  const ids = [];
  const visit = (node) => {
    if (node?.type === "image" && node.attrs?.mediaId) ids.push(node.attrs.mediaId);
    node?.content?.forEach(visit);
  };
  visit(document);
  return ids;
}
