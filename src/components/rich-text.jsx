import { SmartLink } from "@/components/site/smart-link";
import { CmsImage } from "@/components/team/cms-image";
import { isSafeLink } from "@/cms/links";
import { isBlobUrl } from "@/cms/rich-text";
import { cn } from "@/lib/utils";

// Texte de l'éditeur du dashboard, affiché avec des éléments React. Aucun HTML n'est injecté : un
// type inconnu est ignoré.

const MARKS = {
  bold: (children) => <strong>{children}</strong>,
  italic: (children) => <em>{children}</em>,
  underline: (children) => <u>{children}</u>,
  strike: (children) => <s>{children}</s>,
  link: (children, { href }) => (isSafeLink(href) ? <SmartLink href={href}>{children}</SmartLink> : children),
};

const BLOCKS = {
  paragraph: (children) => <p>{children}</p>,
  heading: (children, { level }) => (level === 3 ? <h3>{children}</h3> : <h2>{children}</h2>),
  bulletList: (children) => <ul>{children}</ul>,
  orderedList: (children) => <ol>{children}</ol>,
  listItem: (children) => <li>{children}</li>,
  blockquote: (children) => <blockquote>{children}</blockquote>,
  horizontalRule: () => <hr />,
  hardBreak: () => <br />,
  image: (_, attrs) =>
    isBlobUrl(attrs.src) ? (
      <CmsImage media={{ ...attrs, url: attrs.src }} sizes="(min-width: 768px) 46rem, 100vw" className="w-full" />
    ) : null,
};

function Node({ node }) {
  const { type, text, marks = [], attrs = {}, content = [] } = node;
  if (type === "text") {
    return marks.reduce((children, mark) => MARKS[mark.type]?.(children, mark.attrs ?? {}) ?? children, text);
  }
  return BLOCKS[type]?.(content.map((child, index) => <Node key={index} node={child} />), attrs) ?? null;
}

export function RichText({ document, className }) {
  const nodes = document?.content ?? [];
  if (nodes.length === 0) return null;
  return (
    <div className={cn("rich-text max-w-[46rem] text-base sm:text-lg", className)}>
      {nodes.map((node, index) => <Node key={index} node={node} />)}
    </div>
  );
}
