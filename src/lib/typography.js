// En français, une espace insécable précède « : », « ; », « ! », « ? », « % », « € » et entoure les
// guillemets. Sans elle, un titre peut se couper juste avant le signe.
const text = (value) => value.replace(/ (?=[:;!?»%€])/g, "\u00a0").replace(/« /g, "«\u00a0");

// Applique la règle à un contenu entier : textes, listes et objets. Le reste ne change pas.
export function frenchSpaces(value) {
  if (typeof value === "string") return text(value);
  if (Array.isArray(value)) return value.map(frenchSpaces);
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, frenchSpaces(item)]));
}
