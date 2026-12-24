import { describe, expect, it } from "vitest";
import { gridSpan } from "@/lib/grid";
import { frenchSpaces } from "@/lib/typography";

describe("espaces insécables", () => {
  it("colle le signe à son mot, dans un titre comme dans un contenu entier", () => {
    expect(frenchSpaces("Premier stream : la liste avant d'appuyer sur « Démarrer » !")).toBe(
      "Premier stream\u00a0: la liste avant d'appuyer sur «\u00a0Démarrer\u00a0»\u00a0!",
    );
    const date = new Date(0);
    const content = { title: "Prêt ?", place: 3, date, cover: null, body: [{ text: "90 % de réussite" }] };
    expect(frenchSpaces(content)).toEqual({ title: "Prêt\u00a0?", place: 3, date, cover: null, body: [{ text: "90\u00a0% de réussite" }] });
  });
  it("ne touche ni aux adresses ni aux textes sans espace", () => {
    for (const value of ["https://exemple.com/a?b=c:d", "mailto:contact@exemple.com", "18:30", ""]) expect(frenchSpaces(value)).toBe(value);
  });
});

describe("grille de cartes", () => {
  // Pose les cartes comme le navigateur, rangée par rangée, et rend les cases restées vides.
  const holes = (count, lead, prefix, columns) => {
    const span = (index, axis) => {
      const found = [...gridSpan(index, count, lead).matchAll(new RegExp(`(?:^| )(sm|lg):${axis}-span-(\\d)`, "g"))];
      const own = found.find(([, size]) => size === prefix) ?? (prefix === "lg" ? found.find(([, size]) => size === "sm") : undefined);
      return Number(own?.[2] ?? 1);
    };
    const taken = new Set();
    let at = 0;
    for (let index = 0; index < count; index += 1) {
      const [width, height] = [span(index, "col"), span(index, "row")];
      const free = (cell) => (cell % columns) + width <= columns && Array.from({ length: width }, (_, x) => cell + x).every((c) => !taken.has(c));
      while (!free(at)) at += 1;
      for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) taken.add(at + x + y * columns);
    }
    const rows = Math.ceil((Math.max(...taken) + 1) / columns);
    return rows * columns - taken.size;
  };

  it.each(Array.from({ length: 12 }, (_, index) => index + 1))("reste pleine avec %i cartes", (count) => {
    expect(holes(count, true, "sm", 2)).toBe(0);
    expect(holes(count, true, "lg", 3)).toBe(0);
    expect(holes(count, false, "sm", 2)).toBe(0);
    if (count > 2) expect(holes(count, false, "lg", 3)).toBe(0);
  });
});
