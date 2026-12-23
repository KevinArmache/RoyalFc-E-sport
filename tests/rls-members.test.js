import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, attempt, createDatabase, MEMBERS, OUTSIDERS, rows, VISITOR } from "./helpers/database.js";

const { admin, otherAdmin } = MEMBERS;
const AUTH = { role: "rfc_auth" };

let db;

beforeAll(async () => {
  db = await createDatabase();
  await db.query(
    `INSERT INTO invitation (id, email, "tokenHash", "expiresAt", "acceptedAt", "revokedAt") VALUES
     ('ok', 'ok@example.com', 'h1', now() + interval '7 days', null, null),
     ('expired', 'expired@example.com', 'h2', now() - interval '1 minute', null, null),
     ('used', 'used@example.com', 'h3', now() + interval '7 days', now(), null),
     ('revoked', 'revoked@example.com', 'h4', now() + interval '7 days', null, now())`,
  );
});

afterAll(() => db.close());

describe("secrets", () => {
  it.each(["session", "account", "verification", "rate_limit"])("le site ne lit jamais %s", async (table) => {
    for (const member of [VISITOR, admin]) {
      expect(await attempt(db, member, `SELECT * FROM "${table}"`)).toBe("refus");
    }
  });
});

describe("rôle unique", () => {
  it("ne laisse aucune trace des anciens rôles dans la base", async () => {
    const { rows: columns } = await db.query(
      `SELECT table_name FROM information_schema.columns
       WHERE column_name = 'role' AND table_name IN ('user', 'invitation')`,
    );
    const { rows: routines } = await db.query(
      `SELECT routine_name AS name FROM information_schema.routines WHERE routine_schema = 'app' ORDER BY 1`,
    );
    expect(columns).toEqual([]);
    expect(routines.map((entry) => entry.name)).toEqual([
      "actor_id", "close_sessions", "consume_rate_limit", "guard_member", "is_admin", "protect_content",
      "reset_rate_limit",
    ]);
  });
});

describe("comptes", () => {
  it("ne sont visibles que par un administrateur", async () => {
    for (const outsider of OUTSIDERS) {
      expect(await rows(db, outsider, `SELECT id FROM "user"`)).toEqual([]);
    }
    expect(await rows(db, admin, `SELECT id FROM "user"`)).toHaveLength(4);
  });

  it("se renomment par leur propriétaire seulement", async () => {
    const rename = (id) => `UPDATE "user" SET name = 'Nouveau' WHERE id = '${id}'`;
    expect(await attempt(db, admin, rename("admin"))).toBe(1);
    expect(await attempt(db, admin, rename("admin2"))).toBe("refus");
    for (const outsider of OUTSIDERS) expect(await attempt(db, outsider, rename("suspended"))).toBe(0);
  });

  it("gardent leur adresse e-mail", async () => {
    expect(await attempt(db, admin, `UPDATE "user" SET email = 'x@example.com' WHERE id = 'admin'`)).toBe("refus");
  });

  it("se suspendent et se retirent par un autre administrateur", async () => {
    for (const outsider of OUTSIDERS) {
      expect(await attempt(db, outsider, `UPDATE "user" SET banned = true WHERE id = 'admin2'`)).toBe(0);
      expect(await attempt(db, outsider, `DELETE FROM "user" WHERE id = 'admin2'`)).toBe(0);
    }
    expect(await attempt(db, admin, `UPDATE "user" SET banned = true WHERE id = 'admin2'`)).toBe(1);
    expect(await attempt(db, admin, `UPDATE "user" SET banned = false WHERE id = 'suspended'`)).toBe(1);
    expect(await attempt(db, admin, `DELETE FROM "user" WHERE id = 'admin2'`)).toBe(1);
  });

  it("ne se suspendent ni ne se retirent eux-mêmes : il reste toujours un administrateur", async () => {
    expect(await attempt(db, admin, `UPDATE "user" SET banned = true WHERE id = 'admin'`)).toBe("refus");
    expect(await attempt(db, admin, `UPDATE "user" SET banned = true`)).toBe("refus");
    expect(await attempt(db, admin, `DELETE FROM "user" WHERE id = 'admin'`)).toBe(0);
  });

  it("sont déconnectés aussitôt suspendus", async () => {
    const suspend = (value) =>
      as(db, admin, (tx) => tx.query(`UPDATE "user" SET banned = ${value} WHERE id = 'admin2'`), { commit: true });
    await suspend(true);
    const { rows: left } = await db.query(`SELECT id FROM "session" WHERE "userId" = 'admin2'`);
    expect(left).toEqual([]);
    expect(await rows(db, otherAdmin, `SELECT id FROM "user"`)).toEqual([]);
    await suspend(false);
  });
});

describe("invitations", () => {
  const invite = `INSERT INTO invitation (id, email, "tokenHash", "expiresAt", "invitedById")
    VALUES ('new', 'new@example.com', 'h9', now() + interval '7 days', 'admin')`;

  it("ne sont visibles, créées et annulées que par un administrateur", async () => {
    for (const outsider of OUTSIDERS) {
      expect(await rows(db, outsider, `SELECT id FROM invitation`)).toEqual([]);
      expect(await attempt(db, outsider, invite)).toBe("refus");
      expect(await attempt(db, outsider, `UPDATE invitation SET "revokedAt" = now()`)).toBe(0);
    }
    expect(await attempt(db, admin, invite)).toBe(1);
    expect(await attempt(db, admin, `UPDATE invitation SET "revokedAt" = now() WHERE id = 'ok'`)).toBe(1);
  });

  it("ne changent plus d'adresse ni de lien une fois créées", async () => {
    expect(await attempt(db, admin, `UPDATE invitation SET email = 'x@example.com' WHERE id = 'ok'`)).toBe("refus");
    expect(await attempt(db, admin, `UPDATE invitation SET "tokenHash" = 'x' WHERE id = 'ok'`)).toBe("refus");
  });
});

describe("création de compte", () => {
  const create = (email) => [
    `INSERT INTO "user" (id, name, email, "updatedAt") VALUES ('created', 'Nouveau', $1, now())`,
    [email],
  ];

  it("exige une invitation en cours, même pour Better Auth", async () => {
    expect(await attempt(db, VISITOR, ...create("ok@example.com"), AUTH)).toBe(1);
    for (const email of ["inconnu", "expired", "used", "revoked"]) {
      expect(await attempt(db, VISITOR, ...create(`${email}@example.com`), AUTH)).toBe("refus");
    }
  });

  it("est impossible depuis le site, même pour un administrateur", async () => {
    expect(await attempt(db, admin, ...create("ok@example.com"))).toBe("refus");
  });

  it("ne donne à Better Auth ni la suspension, ni les contenus", async () => {
    expect(await attempt(db, VISITOR, `UPDATE "user" SET banned = false WHERE id = 'suspended'`, [], AUTH)).toBe("refus");
    expect(await attempt(db, VISITOR, `UPDATE "user" SET "mustChangePassword" = false WHERE id = 'admin'`, [], AUTH)).toBe(1);
    expect(await attempt(db, VISITOR, `SELECT * FROM player`, [], AUTH)).toBe("refus");
    expect(await attempt(db, VISITOR, `UPDATE invitation SET email = 'x@example.com'`, [], AUTH)).toBe("refus");
  });
});

describe("limite de tentatives", () => {
  const consume = (max) => `SELECT * FROM app.consume_rate_limit('test', ${max}, 60)`;

  it("bloque au-delà du maximum, puis se remet à zéro", async () => {
    const results = await as(db, VISITOR, async (tx) => {
      const list = [];
      for (let index = 0; index < 3; index += 1) list.push((await tx.query(consume(2))).rows[0]);
      await tx.query(`SELECT app.reset_rate_limit('test')`);
      list.push((await tx.query(consume(2))).rows[0]);
      return list;
    });
    expect(results.map((entry) => entry.allowed)).toEqual([true, true, false, true]);
    expect(results[2].retry_after_seconds).toBeGreaterThan(50);
  });
});
