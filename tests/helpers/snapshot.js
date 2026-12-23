import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const ROOT = join(import.meta.dirname, "../..");
const MIGRATIONS = join(ROOT, "prisma/migrations");
const CACHE = join(ROOT, "node_modules/.cache/rfc-tests");

function readMigrations() {
  return readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((folder) => readFileSync(join(MIGRATIONS, folder, "migration.sql"), "utf8"));
}

// Prépare une fois la base de test, avec les vrais fichiers de migration du projet. Les suites
// en chargent chacune une copie : créer un Postgres neuf prend 20 s, le copier 2 s.
// Le nom du fichier dépend du SQL et de la version de PGlite : changer l'un ou l'autre recrée
// la base, il ne peut donc pas servir une version périmée.
export default async function setup(project) {
  const migrations = readMigrations();
  const { version } = JSON.parse(
    readFileSync(join(ROOT, "node_modules/@electric-sql/pglite/package.json"), "utf8"),
  );
  const key = createHash("sha256").update(JSON.stringify([version, migrations])).digest("hex").slice(0, 16);
  const file = join(CACHE, `${key}.tar`);

  if (!existsSync(file)) {
    rmSync(CACHE, { recursive: true, force: true });
    mkdirSync(CACHE, { recursive: true });
    const db = new PGlite();
    for (const sql of migrations) await db.exec(sql);
    const dump = await db.dumpDataDir("none");
    await db.close();
    // Renommé une fois complet : un arrêt en cours d'écriture ne laisse pas de fichier tronqué.
    writeFileSync(`${file}.tmp`, Buffer.from(await dump.arrayBuffer()));
    renameSync(`${file}.tmp`, file);
  }

  project.provide("snapshot", file);
}
