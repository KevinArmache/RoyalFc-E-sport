import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLLECTIONS, getCollection } from "@/cms/collections";
import { EXAMPLE_CHAPTERS, EXAMPLE_SLUGS, exampleContent, exampleMediaId } from "@/cms/examples";
import { f, initialValues, parseValues, slugify, toFormValues } from "@/cms/fields";
import { isSafeLink, isWebUrl } from "@/cms/links";
import { MENU_ITEM_FIELDS, MENUS, defaultMenuItems } from "@/cms/menus";
import { defaultSections, PAGES, SECTION_TYPES, SEO_FIELDS } from "@/cms/pages";
import { checkContrast, COLOR_TOKENS, completeColors, contrast, PALETTES, palettesCss, paletteVariables } from "@/cms/palettes";
import { cleanDocument, documentMediaIds } from "@/cms/rich-text";
import { utcToZoned, zonedToUtc } from "@/lib/time-zone";

const fill = (slug, values) => ({ ...initialValues(getCollection(slug).fields), ...values });
const parse = (slug, values) => {
  const { fields, refine } = getCollection(slug);
  return parseValues(fields, fill(slug, values), { refine, timeZone: "Africa/Kinshasa" });
};

describe("liens", () => {
  it.each(["/", "/football", "/football#join", "#join", "https://exemple.com", "mailto:a@b.cd", "tel:+243 99 00"])("accepte %s", (link) => {
    expect(isSafeLink(link)).toBe(true);
  });
  it.each(["//evil.com", "/\\evil.com", "javascript:alert(1)", " javascript:alert(1)", "data:text/html,x", "evil.com", ""])("refuse « %s »", (link) => {
    expect(isSafeLink(link)).toBe(false);
  });
  it("n'accepte que le web pour une adresse", () => {
    expect(isWebUrl("https://twitch.tv/x")).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("formulaires", () => {
  it("signale les champs obligatoires et garde les facultatifs vides", () => {
    expect(parse("players", {}).errors).toEqual({ name: "Remplissez le champ « Nom »." });
    expect(parse("players", { name: " Joueur exemple " }).data).toMatchObject({ name: "Joueur exemple", number: null, bio: null, stats: [] });
  });

  it("vide les champs masqués par l'équipe", () => {
    const { data } = parse("players", { name: "Exemple", team: "ESPORT", number: "9", gameId: "g1" });
    expect(data).toMatchObject({ number: null, gameId: "g1" });
    expect(parse("players", { name: "Exemple", number: "9", gameId: "g1" }).data).toMatchObject({ number: 9, gameId: null });
  });

  it("refuse les nombres, choix et textes hors limites", () => {
    expect(parse("players", { name: "Exemple", number: "7.5" }).errors).toHaveProperty("number");
    expect(parse("players", { name: "Exemple", number: "100" }).errors).toHaveProperty("number");
    expect(parse("players", { name: "x".repeat(81) }).errors).toHaveProperty("name");
    expect(parse("players", { name: "Exemple", team: "RUGBY" }).errors).toHaveProperty("team");
    expect(parse("players", { name: { a: 1 } }).errors).toHaveProperty("name");
  });

  it("n'enregistre jamais un champ inconnu", () => {
    const { data } = parse("players", { name: "Exemple", version: "PUBLISHED", id: "autre" });
    expect(data).not.toHaveProperty("version");
    expect(data).not.toHaveProperty("id");
  });

  it("contrôle les listes ligne par ligne", () => {
    const social = (url, platform = "instagram") => parse("players", { name: "Exemple", socials: [{ platform, url }] });
    expect(social("https://instagram.com/x").data.socials).toHaveLength(1);
    expect(social("javascript:alert(1)").errors).toHaveProperty("socials");
    expect(social("https://a.b", "autre").errors).toHaveProperty("socials");
    // Ligne ajoutée puis laissée vide.
    expect(social("").data.socials).toEqual([]);
    expect(parse("players", { name: "Exemple", stats: [{ label: "Buts", value: "" }] }).errors).toHaveProperty("stats");
  });

  it("applique les règles entre plusieurs champs", () => {
    const match = { opponentName: "Adversaire exemple" };
    expect(parse("matches", { ...match, scoreFor: "2" }).errors).toHaveProperty("scoreAgainst");
    expect(parse("matches", { ...match, status: "FINISHED" }).errors).toHaveProperty("scoreFor");
    expect(parse("matches", { ...match, status: "FINISHED", scoreFor: "0", scoreAgainst: "0" }).data).toMatchObject({ scoreFor: 0, scoreAgainst: 0 });
    expect(parse("clips", { title: "Clip" }).errors).toHaveProperty("url");
    expect(parse("standings", { competition: "C", season: "S", rank: "1", teamName: "E", played: "2", won: "1" }).errors).toHaveProperty("played");
  });

  it("tire l'adresse du titre", () => {
    expect(slugify("Été 2026 : l'œuvre & la Coupe !")).toBe("ete-2026-l-oeuvre-la-coupe");
    expect(parse("games", { name: "Jeu Exemple" }).data.slug).toBe("jeu-exemple");
    expect(parse("games", { name: "???" }).errors).toHaveProperty("slug");
  });

  it("revient aux mêmes valeurs après enregistrement", () => {
    const fields = [f.datetime("at", "Date"), f.date("day", "Jour"), f.number("n", "N"), f.text("t", "T"), f.boolean("b", "B")];
    const values = { at: "2026-12-23T18:30", day: "2026-12-24", n: "4", t: "", b: true };
    const { data } = parseValues(fields, values, { timeZone: "Africa/Kinshasa" });
    expect(data.at.toISOString()).toBe("2026-12-23T17:30:00.000Z");
    expect(toFormValues(fields, data, "Africa/Kinshasa")).toEqual(values);
  });
});

describe("fuseau horaire", () => {
  it("suit l'heure d'été", () => {
    for (const local of ["2026-01-15T09:00", "2026-07-15T09:00", "2026-10-25T12:00", "2026-03-29T12:00"]) {
      expect(utcToZoned(zonedToUtc(local, "Europe/Paris"), "Europe/Paris")).toBe(local);
    }
  });
  it("refuse une date impossible", () => {
    for (const local of ["2026-02-30T10:00", "demain", "2026-13-01T10:00", ""]) expect(zonedToUtc(local)).toBeNull();
  });
});

describe("listes du dashboard", () => {
  const startsAt = new Date("2026-12-23T23:30:00Z");

  it("affiche les dates dans le fuseau du club", () => {
    const row = { startsAt, status: "SCHEDULED", game: null, competition: null };
    expect(getCollection("matches").detail(row, "Africa/Kinshasa")).toContain("24 déc. 2026");
    expect(getCollection("matches").detail(row, "America/New_York")).toContain("23 déc. 2026");
  });

  it("garde le jour d'une photo, quel que soit le fuseau du club", () => {
    const { fields, detail } = getCollection("gallery");
    for (const timeZone of ["Africa/Kinshasa", "America/Los_Angeles", "Pacific/Auckland"]) {
      const { data } = parseValues(fields, { team: "FOOTBALL", mediaId: "m1", caption: "", takenAt: "2026-05-01" }, { timeZone });
      expect(detail(data, timeZone)).toBe("1 mai 2026");
    }
  });
});

describe("texte mis en forme", () => {
  const paragraph = (...content) => ({ type: "doc", content: [{ type: "paragraph", content }] });
  it("retire les liens dangereux, les éléments et attributs inconnus", () => {
    const clean = cleanDocument({
      type: "doc",
      content: [
        { type: "paragraph", attrs: { onclick: "x" }, content: [{ type: "text", text: "a", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }, { type: "bold" }] }] },
        { type: "script", content: [{ type: "text", text: "alert(1)" }] },
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Titre" }] },
        { type: "image", attrs: { mediaId: "m1", src: "https://evil.com/x.png" } },
      ],
    });
    expect(clean).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a", marks: [{ type: "bold" }] }] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Titre" }] },
      ],
    });
  });
  it("garde les images de la médiathèque et les retrouve", () => {
    const image = { type: "image", attrs: { mediaId: "m1", src: "https://abc.public.blob.vercel-storage.com/images/a.webp" } };
    const clean = cleanDocument({ type: "doc", content: [image] });
    expect(documentMediaIds(clean)).toEqual(["m1"]);
  });
  it("refuse un texte trop long ou illisible", () => {
    expect(cleanDocument(paragraph({ type: "text", text: "a".repeat(200_001) }))).toBeNull();
    expect(cleanDocument("<p>")).toBeNull();
  });
});

describe("couleurs", () => {
  it("mesure le contraste comme la norme", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });
  it.each(PALETTES.map((palette) => [palette.label, palette]))("%s : lisible, et identique à globals.css", (_label, palette) => {
    expect(checkContrast(palette.colors).filter(({ ok }) => !ok)).toEqual([]);

    const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
    const dark = palette.mode === "DARK" ? `[data-section="${palette.team.toLowerCase()}"][data-theme="dark"]` : `[data-section="${palette.team.toLowerCase()}"]`;
    const start = css.indexOf(palette.mode === "DARK" ? dark : `\n${dark}`);
    const block = css.slice(css.indexOf("{", start), css.indexOf("}", start));
    const variables = paletteVariables(palette.colors);
    for (const [name, value] of Object.entries(variables)) {
      if (name !== "--surface-strong") expect(block, `${palette.label} ${name}`).toContain(`${name}: ${value};`);
    }
  });
  it("n'écrit que les palettes modifiées, jamais une valeur étrangère", () => {
    const row = (colors) => [{ team: "ESPORT", mode: "DARK", colors }];
    expect(palettesCss(row({}))).toBe("");
    expect(palettesCss(row({ primary: "red}</style><script>" }))).toBe("");
    expect(palettesCss(row({ primary: "#00FF88" }))).toContain('[data-section="esport"][data-theme="dark"]{');
    expect(completeColors("esport-dark", null)).toEqual(PALETTES.find(({ id }) => id === "esport-dark").colors);
    expect(COLOR_TOKENS.map(({ name }) => name).sort()).toEqual(Object.keys(PALETTES[0].colors).sort());
  });
});

describe("valeurs de départ", () => {
  it("passent leur propre validation", () => {
    for (const [page, { seo }] of Object.entries(PAGES)) {
      for (const { type, content } of defaultSections(page)) {
        const { fields } = SECTION_TYPES[type];
        expect(parseValues(fields, toFormValues(fields, content)).errors, `${page} ${type}`).toBeUndefined();
        expect(parseValues(fields, toFormValues(fields, content)).data).toEqual(content);
      }
      expect(parseValues(SEO_FIELDS, toFormValues(SEO_FIELDS, seo)).errors).toBeUndefined();
    }
    for (const menu of Object.keys(MENUS)) {
      for (const item of defaultMenuItems(menu)) expect(parseValues(MENU_ITEM_FIELDS, item).errors).toBeUndefined();
    }
  });
});

describe("contenu provisoire", () => {
  const NOW = new Date("2026-12-23T18:00:00Z");
  const files = Object.keys(JSON.parse(readFileSync("assets/examples/media.json", "utf8")));
  const known = new Set(files.map(exampleMediaId));
  const content = exampleContent(NOW, (id) => known.has(id));

  it("est nommé comme tel, et passe la validation du dashboard", () => {
    for (const { slug, rows } of content) {
      const { fields, refine } = getCollection(slug);
      expect(new Set(rows.map(({ id }) => id)).size, slug).toBe(rows.length);
      for (const row of rows) {
        expect(row.id).toMatch(/^example-/);
        expect(JSON.stringify({ ...row, id: null }).toLowerCase(), `${slug} ${row.id}`).toContain("exemple");
        // Un champ absent de l'exemple garde sa valeur de départ.
        const given = fields.filter(({ name }) => row[name] !== undefined);
        const { errors } = parseValues(fields, { ...initialValues(fields), ...toFormValues(given, row) }, { refine, timeZone: "Africa/Kinshasa" });
        expect(errors, `${slug} ${row.id}`).toBeUndefined();
      }
    }
    expect(EXAMPLE_SLUGS).toEqual(content.map(({ slug }) => slug));
    expect(COLLECTIONS.map(({ slug }) => slug)).toEqual(expect.arrayContaining(EXAMPLE_SLUGS));
  });

  it("se tient : relations dans l'ordre, dates autour d'aujourd'hui, classement juste", () => {
    const rowsOf = (slug) => content.find((entry) => entry.slug === slug).rows;
    const targets = { gameId: "games", tournamentId: "tournaments", playerId: "players" };
    for (const { slug, rows } of content) {
      for (const row of rows) {
        for (const [field, target] of Object.entries(targets)) {
          if (!row[field]) continue;
          expect(rowsOf(target).map(({ id }) => id), `${row.id} ${field}`).toContain(row[field]);
          expect(EXAMPLE_SLUGS.indexOf(target), `${target} avant ${slug}`).toBeLessThan(EXAMPLE_SLUGS.indexOf(slug));
        }
      }
    }
    for (const { id, status = "SCHEDULED", startsAt } of rowsOf("matches")) expect(startsAt > NOW, id).toBe(status === "SCHEDULED");
    const points = rowsOf("standings").map((row) => row.points);
    expect(points).toEqual(points.toSorted((a, b) => b - a));
    const sum = (field) => rowsOf("standings").reduce((total, row) => total + row[field], 0);
    expect(sum("won")).toBe(sum("lost"));
    expect(sum("goalsFor")).toBe(sum("goalsAgainst"));
  });

  it("n'appelle que des fichiers fournis, et se passe d'images si elles manquent", () => {
    const used = new Set(JSON.stringify(content).match(/example-media-[\w-]+/g));
    const chapters = Object.values(EXAMPLE_CHAPTERS).flatMap((images) => Object.values(images)).map(exampleMediaId);
    expect([...known].filter((id) => !used.has(id) && !chapters.includes(id))).toEqual([]);
    for (const id of chapters) expect(known, id).toContain(id);
    for (const [page, images] of Object.entries(EXAMPLE_CHAPTERS)) for (const type of Object.keys(images)) expect(PAGES[page].sections).toHaveProperty(type);
    expect(JSON.stringify(exampleContent(NOW))).not.toContain("example-media-");
  });
});
