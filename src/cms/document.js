// Pour écrire un texte mis en forme dans le code (confidentialité, articles d'exemple), au format de
// l'éditeur du dashboard.

const text = (value) => ({ type: "text", text: value });

export const paragraph = (value) => ({ type: "paragraph", content: [text(value)] });
export const heading = (value) => ({ type: "heading", attrs: { level: 2 }, content: [text(value)] });
export const quote = (value) => ({ type: "blockquote", content: [paragraph(value)] });
export const list = (...items) => ({
  type: "bulletList",
  content: items.map((item) => ({ type: "listItem", content: [paragraph(item)] })),
});
export const doc = (...content) => ({ type: "doc", content });
