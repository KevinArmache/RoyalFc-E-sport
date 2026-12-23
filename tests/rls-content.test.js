import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { attempt, createDatabase, MEMBERS, OUTSIDERS, rows, VISITOR } from "./helpers/database.js";

const { admin } = MEMBERS;

// Contenus et configuration du site : toutes les tables à deux versions.
const VERSIONED = [
  "game", "player", "staff_member", "match", "standing_row", "trophy", "tournament", "stream", "clip",
  "article", "gallery_item", "recruitment_offer", "sponsor",
  "page_section", "menu_item", "theme_palette", "page_seo", "site_settings",
];

// Colonnes obligatoires de chaque table, pour créer une ligne minimale.
const REQUIRED = {
  player: { team: "FOOTBALL", name: "Joueur exemple" },
  staff_member: { team: "FOOTBALL", name: "Membre exemple", role: "Coach" },
  match: { team: "FOOTBALL", opponentName: "Adversaire exemple" },
  standing_row: { competition: "Championnat", season: "2026", rank: 1, teamName: "Équipe exemple" },
  trophy: { team: "FOOTBALL", title: "Trophée exemple" },
  game: { slug: "jeu-exemple", name: "Jeu exemple" },
  tournament: { gameId: "game-1", name: "Tournoi exemple" },
  stream: { platform: "TWITCH", url: "https://example.com", title: "Stream exemple" },
  clip: { title: "Clip exemple" },
  article: { team: "FOOTBALL", slug: "article-exemple", title: "Article exemple" },
  gallery_item: { team: "FOOTBALL", mediaId: "media-1" },
  recruitment_offer: { team: "FOOTBALL", title: "Offre exemple" },
  sponsor: { name: "Sponsor exemple" },
  menu_item: { menu: "football", label: "Effectif", href: "/football/squad" },
  theme_palette: { team: "FOOTBALL", mode: "LIGHT" },
  page_seo: { page: "football" },
  site_settings: {},
  page_section: { page: "football", type: "hero" },
};

function insertSql(table, id, version, overrides = {}) {
  const values = { id, version, updatedAt: new Date(), ...REQUIRED[table], ...overrides };
  const columns = Object.keys(values);
  return [
    `INSERT INTO "${table}" (${columns.map((name) => `"${name}"`).join(", ")})
     VALUES (${columns.map((_, index) => `$${index + 1}`).join(", ")})`,
    Object.values(values),
  ];
}

let db;

beforeAll(async () => {
  db = await createDatabase();
  await db.query(
    `INSERT INTO media (id, kind, url, pathname, size, "mimeType", "updatedAt", "isPublic") VALUES
     ('media-1', 'IMAGE', 'https://blob/1', '1', 10, 'image/webp', now(), true),
     ('media-2', 'IMAGE', 'https://blob/2', '2', 10, 'image/webp', now(), false)`,
  );
  for (const table of VERSIONED) {
    const id = table === "site_settings" ? "site" : `${table}-1`;
    await db.query(...insertSql(table, id, "DRAFT"));
    await db.query(...insertSql(table, id, "PUBLISHED"));
  }
});

afterAll(() => db.close());

describe("toutes les tables", () => {
  it("ont les RLS activées", async () => {
    const { rows: open } = await db.query(
      `SELECT relname FROM pg_class WHERE relnamespace = 'public'::regnamespace
       AND relkind IN ('r', 'p') AND NOT relrowsecurity`,
    );
    expect(open).toEqual([]);
  });

  it("restent fermées aux rôles non prévus", async () => {
    const { rows: grants } = await db.query(
      `SELECT DISTINCT table_name FROM information_schema.role_table_grants
       WHERE table_schema IN ('public', 'app') AND grantee = 'PUBLIC'`,
    );
    expect(grants).toEqual([]);
  });

  it("n'appartiennent à aucun rôle du site, qui ne contourne pas les RLS", async () => {
    const { rows: roles } = await db.query(
      `SELECT rolname, rolsuper, rolbypassrls, rolcreaterole FROM pg_roles WHERE rolname LIKE 'rfc_%' ORDER BY 1`,
    );
    expect(roles).toEqual([
      { rolname: "rfc_app", rolsuper: false, rolbypassrls: false, rolcreaterole: false },
      { rolname: "rfc_auth", rolsuper: false, rolbypassrls: false, rolcreaterole: false },
    ]);
  });
});

describe.each(VERSIONED)("%s", (table) => {
  const draft = `UPDATE "${table}" SET position = 5 WHERE version = 'DRAFT'`;

  it("montre seulement la version publiée aux visiteurs, le brouillon en plus à un administrateur", async () => {
    for (const outsider of OUTSIDERS) {
      expect(await rows(db, outsider, `SELECT version FROM "${table}"`)).toEqual([{ version: "PUBLISHED" }]);
    }
    expect(await rows(db, admin, `SELECT version FROM "${table}"`)).toHaveLength(2);
  });

  it("ne change que pour un administrateur", async () => {
    // Une ligne de plus : même identifiant pour les réglages, qui n'en ont qu'un.
    const id = table === "site_settings" ? "site" : `${table}-2`;
    const other = { game: { slug: "autre" }, article: { slug: "autre" }, page_seo: { page: "esport" }, theme_palette: { mode: "DARK" } };
    const [insert, values] = insertSql(table, id, "DRAFT", other[table]);

    for (const outsider of OUTSIDERS) {
      expect(await attempt(db, outsider, draft)).toBe(0);
      expect(await attempt(db, outsider, `DELETE FROM "${table}"`)).toBe(0);
      expect(await attempt(db, outsider, insert, values)).toBe("refus");
    }
    expect(await attempt(db, admin, draft)).toBe(1);
    if (table !== "site_settings") expect(await attempt(db, admin, insert, values)).toBe(1);
  });
});

describe("suppression d'un contenu", () => {
  it("retire la version en ligne seule, ou le contenu entier", async () => {
    expect(await attempt(db, admin, `DELETE FROM trophy WHERE version = 'PUBLISHED'`)).toBe(1);
    expect(await attempt(db, admin, `DELETE FROM trophy WHERE id = 'trophy-1'`)).toBe(2);
  });
});

describe("médiathèque", () => {
  const add = `INSERT INTO media (id, kind, url, pathname, size, "mimeType", "updatedAt", "uploadedById")
    VALUES ('media-3', 'IMAGE', 'https://blob/3', '3', 10, 'image/webp', now(), $1)`;

  it("cache aux visiteurs les médias jamais publiés", async () => {
    expect(await rows(db, VISITOR, `SELECT id FROM media`)).toEqual([{ id: "media-1" }]);
    expect(await rows(db, admin, `SELECT id FROM media`)).toHaveLength(2);
  });

  it("n'accepte que les envois d'un administrateur", async () => {
    expect(await attempt(db, admin, add, ["admin"])).toBe(1);
    for (const outsider of OUTSIDERS) expect(await attempt(db, outsider, add, [null])).toBe("refus");
  });

  it("protège un média utilisé contre la suppression", async () => {
    for (const outsider of OUTSIDERS) expect(await attempt(db, outsider, `DELETE FROM media`)).toBe(0);
    expect(await attempt(db, admin, `DELETE FROM media WHERE id = 'media-2'`)).toBe(1);
    await expect(attempt(db, admin, `DELETE FROM media WHERE id = 'media-1'`)).rejects.toMatchObject({ code: "23001" });
  });
});

describe("relations entre contenus", () => {
  it("empêchent de publier un contenu lié à un jeu non publié", async () => {
    await expect(
      db.transaction(async (tx) => {
        await tx.query(...insertSql("game", "game-draft", "DRAFT", { slug: "brouillon" }));
        await tx.query(...insertSql("player", "player-draft", "DRAFT", { gameId: "game-draft" }));
        await tx.query(...insertSql("player", "player-draft", "PUBLISHED", { gameId: "game-draft" }));
      }),
    ).rejects.toMatchObject({ code: "23503" });
  });
});

describe("messages et candidatures", () => {
  const message = `INSERT INTO contact_message (id, name, email, subject, message, status, "updatedAt")
    VALUES ('m1', 'Visiteur', 'v@example.com', 'Bonjour', 'Texte', $1, now())`;
  const application = `INSERT INTO application
    (id, team, name, email, message, "consentAt", "updatedAt", "isMinor", "guardianName", "guardianContact")
    VALUES ('a1', 'ESPORT', 'Candidat', 'c@example.com', 'Texte', now(), now(), $1, $2, $3)`;

  it("s'envoient sans compte, sans pouvoir être relus", async () => {
    expect(await attempt(db, VISITOR, message, ["NEW"])).toBe(1);
    expect(await attempt(db, VISITOR, message, ["DONE"])).toBe("refus");
    const seen = await rows(db, VISITOR, `WITH added AS (SELECT 1) SELECT id FROM contact_message`);
    expect(seen).toEqual([]);
  });

  it("ne sont lus et traités que par un administrateur", async () => {
    await db.transaction(async (tx) => {
      await tx.query(message, ["NEW"]);
    });
    for (const outsider of OUTSIDERS) {
      expect(await rows(db, outsider, `SELECT id FROM contact_message`)).toEqual([]);
      expect(await attempt(db, outsider, `UPDATE contact_message SET status = 'DONE'`)).toBe(0);
    }
    expect(await rows(db, admin, `SELECT id FROM contact_message`)).toEqual([{ id: "m1" }]);
    expect(await attempt(db, admin, `UPDATE contact_message SET status = 'DONE'`)).toBe(1);
  });

  it("exigent un représentant légal pour un mineur", async () => {
    await expect(attempt(db, VISITOR, application, [true, null, null])).rejects.toMatchObject({ code: "23514" });
    await expect(attempt(db, VISITOR, application, [true, "  ", "0999"])).rejects.toMatchObject({ code: "23514" });
    expect(await attempt(db, VISITOR, application, [true, "Parent", "0999"])).toBe(1);
    expect(await attempt(db, VISITOR, application, [false, null, null])).toBe(1);
  });
});
