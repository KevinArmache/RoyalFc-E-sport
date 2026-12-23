import { globSync } from "node:fs";
import { expect, it } from "vitest";
import { MENUS } from "@/cms/menus";
import { PAGES } from "@/cms/pages";

// Chaque page réglable dans le dashboard existe, et chaque lien de départ mène quelque part.
const files = new Set(
  globSync("src/app/(site)/**/page.jsx").map((file) => {
    const path = file.replaceAll("\\", "/").replace("src/app/(site)", "").replace(/\/page\.jsx$/, "").replace(/\/\([^)]+\)/g, "");
    return path || "/";
  }),
);

it("toutes les pages du dashboard ont leur adresse", () => {
  const paths = Object.values(PAGES).map(({ path }) => path);
  expect(new Set(paths).size).toBe(paths.length);
  for (const path of paths) expect(files, path).toContain(path);
});

it("les liens de départ mènent à une page, et à un chapitre qui existe", () => {
  const buttons = Object.values(PAGES).flatMap(({ path, sections }) =>
    Object.values(sections).map(({ buttonHref }) => (buttonHref?.startsWith("#") ? `${path}${buttonHref}` : buttonHref)).filter(Boolean),
  );
  const links = [...Object.values(MENUS).flatMap(({ items }) => items.map(([, href]) => href)), ...buttons];
  expect(links.length).toBeGreaterThan(10);
  for (const link of links) {
    const [path, anchor] = link.split("#");
    expect(files, link).toContain(path);
    if (anchor) expect(Object.values(PAGES).find((page) => page.path === path).sections, link).toHaveProperty(anchor);
  }
});
