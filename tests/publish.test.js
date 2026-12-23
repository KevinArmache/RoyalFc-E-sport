import { Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getTable, TABLES } from "@/cms/tables";
import { countPending, deleteRow, discardRow, publishRows, reorderRows, unpublishRow } from "@/lib/publish";
import { as, createDatabase, MEMBERS, OUTSIDERS, rows, VISITOR } from "./helpers/database.js";

// Le vrai SQL de publication, joué sur le vrai schéma, avec les règles d'accès (RLS).
const { admin } = MEMBERS;
let db;

const client = (tx) => {
  const query = (strings, values) => {
    const sql = Prisma.sql(strings, ...values);
    return tx.query(sql.text, sql.values);
  };
  return {
    $queryRaw: async (strings, ...values) => (await query(strings, values)).rows,
    $executeRaw: async (strings, ...values) => (await query(strings, values)).affectedRows,
  };
};
const run = (work, member = admin) => as(db, member, (tx) => work(client(tx), tx), { commit: true });

const insert = (table, values) => {
  const row = { version: "DRAFT", updatedAt: new Date(), ...values };
  const columns = Object.keys(row);
  return db.query(
    `INSERT INTO "${table}" (${columns.map((column) => `"${column}"`).join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})`,
    Object.values(row),
  );
};
const read = async (table, id) => {
  const { rows: found } = await db.query(`SELECT * FROM "${table}" WHERE id = $1`, [id]);
  return Object.fromEntries(found.map((row) => [row.version, row]));
};

beforeAll(async () => {
  db = await createDatabase();
  await db.query(
    `INSERT INTO media (id, kind, url, pathname, size, "mimeType", "updatedAt") VALUES
     ('photo', 'IMAGE', 'https://blob/1', '1', 1, 'image/webp', now()), ('inline', 'IMAGE', 'https://blob/2', '2', 1, 'image/webp', now()),
     ('unused', 'IMAGE', 'https://blob/3', '3', 1, 'image/webp', now()), ('section', 'IMAGE', 'https://blob/4', '4', 1, 'image/webp', now())`,
  );
});
afterAll(() => db.close());

describe("publication", () => {
  const players = getTable("players");

  it("copie le brouillon en ligne, avec sa photo", async () => {
    await insert("player", { id: "p1", team: "FOOTBALL", name: "Exemple", photoId: "photo", stats: JSON.stringify([{ label: "Buts", value: "1" }]) });
    expect(await rows(db, VISITOR, `SELECT id FROM player`)).toEqual([]);
    expect(await run((tx) => publishRows(tx, players, ["p1"]))).toBe(1);

    const { DRAFT, PUBLISHED } = await read("player", "p1");
    expect(PUBLISHED).toMatchObject({ name: "Exemple", stats: [{ label: "Buts", value: "1" }], hasChanges: false });
    expect(DRAFT.hasChanges).toBe(false);
    expect(DRAFT.publishedAt).toEqual(PUBLISHED.publishedAt);
    // Le formulaire ouvert ailleurs reste enregistrable.
    expect(DRAFT.updatedAt).toEqual(PUBLISHED.updatedAt);
    expect(await rows(db, VISITOR, `SELECT id FROM media`)).toEqual([{ id: "photo" }]);
  });

  it("met à jour, abandonne puis dépublie", async () => {
    await db.query(`UPDATE player SET name = 'Nouveau', "hasChanges" = true WHERE id = 'p1' AND version = 'DRAFT'`);
    expect((await read("player", "p1")).PUBLISHED.name).toBe("Exemple");
    expect(await run((tx) => discardRow(tx, players, "p1"))).toBe(1);
    expect((await read("player", "p1")).DRAFT).toMatchObject({ name: "Exemple", hasChanges: false });

    await db.query(`UPDATE player SET name = 'Nouveau', "hasChanges" = true WHERE id = 'p1' AND version = 'DRAFT'`);
    await run((tx) => publishRows(tx, players));
    expect((await read("player", "p1")).PUBLISHED.name).toBe("Nouveau");

    expect(await run((tx) => unpublishRow(tx, players, "p1"))).toBe(1);
    const after = await read("player", "p1");
    expect(after.PUBLISHED).toBeUndefined();
    expect(after.DRAFT).toMatchObject({ name: "Nouveau", hasChanges: true, publishedAt: null });
    expect(await run((tx) => deleteRow(tx, players, "p1"))).toBe(1);
  });

  it("refuse un joueur dont le jeu n'est pas en ligne, accepte les deux ensemble", async () => {
    await insert("game", { id: "g1", slug: "jeu", name: "Jeu" });
    await insert("player", { id: "p2", team: "ESPORT", name: "Exemple", gameId: "g1" });
    await expect(run((tx) => publishRows(tx, players, ["p2"]))).rejects.toMatchObject({ code: "23503" });
    await run(async (tx) => {
      for (const table of TABLES) await publishRows(tx, table);
    });
    expect((await read("player", "p2")).PUBLISHED.gameId).toBe("g1");
    await expect(run((tx) => unpublishRow(tx, getTable("games"), "g1"))).rejects.toMatchObject({ code: expect.stringMatching(/^23(503|001)$/) });
  });

  it("rend publiques les images d'un article et d'une section", async () => {
    const body = { type: "doc", content: [{ type: "image", attrs: { mediaId: "inline" } }] };
    await insert("article", { id: "a1", team: "FOOTBALL", slug: "a", title: "A", body: JSON.stringify(body) });
    await insert("page_section", { id: "s1", page: "football", type: "origins", content: JSON.stringify({ image: "section" }) });
    await run((tx) => publishRows(tx, getTable("news"), ["a1"]));
    await run((tx) => publishRows(tx, getTable("pages"), ["s1"]));
    const seen = await rows(db, VISITOR, `SELECT id FROM media ORDER BY id`);
    expect(seen.map(({ id }) => id)).toEqual(["inline", "photo", "section"]);
  });

  it("change l'ordre des seules lignes déplacées", async () => {
    for (const [position, id] of ["t1", "t2", "t3"].entries()) {
      await insert("trophy", { id, team: "FOOTBALL", title: id, position, hasChanges: false });
    }
    expect(await run((tx) => reorderRows(tx, getTable("trophies"), ["t2", "t1", "t3"]))).toBe(2);
    const { rows: order } = await db.query(`SELECT id, "hasChanges" FROM trophy ORDER BY position`);
    expect(order).toEqual([{ id: "t2", hasChanges: true }, { id: "t1", hasChanges: true }, { id: "t3", hasChanges: false }]);
    expect(await run((tx) => countPending(tx))).toMatchObject({ trophies: 2, players: 0 });
  });

  it("publie chaque table du site", async () => {
    // Aucune erreur de colonne ou de type, même sans ligne à publier.
    for (const table of TABLES) await expect(run((tx) => publishRows(tx, table, ["absent"]))).resolves.toBe(0);
  });

  it("ne fait rien pour quelqu'un d'autre qu'un administrateur", async () => {
    await insert("sponsor", { id: "sp", name: "Exemple" });
    for (const outsider of OUTSIDERS) {
      expect(await run((tx) => publishRows(tx, getTable("sponsors"), ["sp"]), outsider)).toBe(0);
      expect(await run((tx) => reorderRows(tx, getTable("trophies"), ["t3", "t1"]), outsider)).toBe(0);
      expect(await run((tx) => deleteRow(tx, getTable("sponsors"), "sp"), outsider)).toBe(0);
    }
    expect(Object.keys(await read("sponsor", "sp"))).toEqual(["DRAFT"]);
  });
});
