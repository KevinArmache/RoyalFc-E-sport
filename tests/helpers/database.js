import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { inject } from "vitest";

// Comptes de test. Le jeton de session sert d'identité à chaque requête, comme sur le site.
export const MEMBERS = {
  admin: { id: "admin", token: "tok-admin" },
  otherAdmin: { id: "admin2", token: "tok-admin2" },
  suspended: { id: "suspended", token: "tok-suspended", banned: true },
  expired: { id: "expired", token: "tok-expired", expired: true },
};

export const VISITOR = null;

// Tous ceux qui ne doivent avoir aucun droit : session absente, inconnue, expirée ou suspendue.
export const OUTSIDERS = [VISITOR, { token: "jeton-inconnu" }, MEMBERS.suspended, MEMBERS.expired];

// Postgres local, propre à chaque suite : copie de la base préparée par snapshot.js.
export async function createDatabase() {
  const db = new PGlite({ loadDataDir: new Blob([readFileSync(inject("snapshot"))]) });

  for (const member of Object.values(MEMBERS)) {
    await db.query(
      `INSERT INTO "user" (id, name, email, banned, "updatedAt") VALUES ($1, $2, $3, $4, now())`,
      [member.id, `Compte ${member.id}`, `${member.id}@example.com`, Boolean(member.banned)],
    );
    await db.query(
      `INSERT INTO "session" (id, token, "userId", "expiresAt", "updatedAt")
       VALUES ($1, $2, $3, now() + $4::interval, now())`,
      [`session-${member.id}`, member.token, member.id, member.expired ? "-1 minute" : "1 day"],
    );
  }
  return db;
}

// Exécute une action comme le site : rôle limité, jeton transmis, puis annulation (sauf commit).
export async function as(db, member, run, { role = "rfc_app", commit = false } = {}) {
  let result;
  await db
    .transaction(async (tx) => {
      await tx.exec(`SET LOCAL ROLE ${role}`);
      await tx.query(`SELECT set_config('app.session_token', $1, true)`, [member?.token ?? ""]);
      result = await run(tx);
      if (!commit) await tx.rollback();
    });
  return result;
}

// Nombre de lignes touchées par une écriture, ou « refus » si la base la rejette.
export async function attempt(db, member, sql, params = [], options) {
  try {
    const { affectedRows } = await as(db, member, (tx) => tx.query(sql, params), options);
    return affectedRows ?? 0;
  } catch (error) {
    if (error.code === "42501") return "refus";
    throw error;
  }
}

export async function rows(db, member, sql, params = [], options) {
  return (await as(db, member, (tx) => tx.query(sql, params), options)).rows;
}
