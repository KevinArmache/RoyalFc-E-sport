"use client";

import { useState } from "react";
import { mergeAttributes, Node } from "@tiptap/react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  BoldIcon, Heading2Icon, Heading3Icon, ImageIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, MinusIcon,
  QuoteIcon, RedoIcon, StrikethroughIcon, UnderlineIcon, UndoIcon,
} from "lucide-react";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSafeLink } from "@/cms/links";
import { cn } from "@/lib/utils";

// Image de la médiathèque : garde son identifiant, pour la publier avec l'article.
const MediaImage = Node.create({
  name: "image",
  group: "block",
  draggable: true,
  addAttributes: () => ({
    mediaId: { default: null }, src: { default: null }, alt: { default: "" }, width: { default: null }, height: { default: null },
  }),
  parseHTML: () => [{ tag: "img[data-media-id]" }],
  renderHTML: ({ HTMLAttributes: { mediaId, ...attributes } }) => ["img", mergeAttributes(attributes, { "data-media-id": mediaId })],
});

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    link: { openOnClick: false, autolink: true, isAllowedUri: (url) => isSafeLink(url) },
  }),
  MediaImage,
];

export default function RichTextEditor({ id, label, value, onChange, ...aria }) {
  const [linkUrl, setLinkUrl] = useState(null);
  const editor = useEditor({
    extensions,
    content: value,
    // Ce composant ne s'affiche que dans le navigateur (FieldInput le charge avec ssr: false).
    immediatelyRender: true,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        ...(aria["aria-describedby"] && { "aria-describedby": aria["aria-describedby"] }),
        class: "rich-text min-h-60 px-4 py-3 focus:outline-none",
      },
    },
    // Copie en objets ordinaires : ceux de l'éditeur n'ont pas de prototype, et React refuse de les
    // transmettre à une Server Action.
    onUpdate: ({ editor: current }) => onChange(structuredClone(current.getJSON())),
  });
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current && {
        bold: current.isActive("bold"), italic: current.isActive("italic"), underline: current.isActive("underline"),
        strike: current.isActive("strike"), h2: current.isActive("heading", { level: 2 }), h3: current.isActive("heading", { level: 3 }),
        bulletList: current.isActive("bulletList"), orderedList: current.isActive("orderedList"),
        blockquote: current.isActive("blockquote"), link: current.isActive("link"),
        undo: current.can().undo(), redo: current.can().redo(),
      },
  });
  if (!editor || !active) return <div className="fx-skeleton h-60 rounded-md" />;

  const run = (command) => () => command(editor.chain().focus()).run();
  const tools = [
    ["Gras", BoldIcon, run((c) => c.toggleBold()), active.bold],
    ["Italique", ItalicIcon, run((c) => c.toggleItalic()), active.italic],
    ["Souligné", UnderlineIcon, run((c) => c.toggleUnderline()), active.underline],
    ["Barré", StrikethroughIcon, run((c) => c.toggleStrike()), active.strike],
    ["Titre", Heading2Icon, run((c) => c.toggleHeading({ level: 2 })), active.h2],
    ["Sous-titre", Heading3Icon, run((c) => c.toggleHeading({ level: 3 })), active.h3],
    ["Liste", ListIcon, run((c) => c.toggleBulletList()), active.bulletList],
    ["Liste numérotée", ListOrderedIcon, run((c) => c.toggleOrderedList()), active.orderedList],
    ["Citation", QuoteIcon, run((c) => c.toggleBlockquote()), active.blockquote],
    ["Séparateur", MinusIcon, run((c) => c.setHorizontalRule()), false],
    ["Lien", LinkIcon, () => setLinkUrl(editor.getAttributes("link").href ?? ""), active.link],
  ];

  const invalidLink = Boolean(linkUrl) && !isSafeLink(linkUrl.trim());
  function applyLink() {
    if (invalidLink) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (linkUrl.trim()) chain.setLink({ href: linkUrl.trim() }).run();
    else chain.unsetLink().run();
    setLinkUrl(null);
  }

  return (
    <div className="rounded-md border border-input bg-background transition-[border-color,box-shadow] duration-300 focus-within:border-primary focus-within:shadow-glow">
      <div role="toolbar" aria-label="Mise en forme" className="sticky top-[4.5rem] z-10 flex flex-wrap gap-0.5 rounded-t-md border-b border-border bg-background p-1">
        {tools.map(([name, Icon, onClick, pressed]) => (
          <Tool key={name} name={name} onClick={onClick} aria-pressed={pressed}>
            <Icon aria-hidden="true" />
          </Tool>
        ))}
        <MediaPicker
          onPick={({ id: mediaId, url: src, alt, width, height }) =>
            editor.chain().focus().insertContent({ type: "image", attrs: { mediaId, src, alt, width, height } }).run()
          }
        >
          <Tool name="Image">
            <ImageIcon aria-hidden="true" />
          </Tool>
        </MediaPicker>
        <Tool name="Annuler la dernière action" onClick={run((c) => c.undo())} disabled={!active.undo}>
          <UndoIcon aria-hidden="true" />
        </Tool>
        <Tool name="Rétablir" onClick={run((c) => c.redo())} disabled={!active.redo}>
          <RedoIcon aria-hidden="true" />
        </Tool>
      </div>

      {linkUrl !== null && (
        <div className="flex flex-col gap-2 border-b border-border p-2 sm:flex-row">
          <Input
            autoFocus
            aria-label="Adresse du lien"
            aria-invalid={invalidLink || undefined}
            placeholder="https://... (vide pour retirer le lien)"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setLinkUrl(null);
            }}
          />
          <Button variant="secondary" onClick={applyLink} disabled={invalidLink}>
            Appliquer
          </Button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

function Tool({ name, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      // Le curseur reste dans l'article : une lettre tapée juste après le clic n'est pas perdue, et le
      // clavier du téléphone ne se ferme pas.
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        "grid size-10 place-items-center rounded-md transition-colors hover:bg-surface-strong disabled:opacity-40 [&_svg]:size-4",
        "aria-pressed:bg-primary aria-pressed:text-primary-foreground",
        className,
      )}
      {...props}
    />
  );
}
