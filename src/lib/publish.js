import "server-only";

import { Prisma } from "@prisma/client";
import { TABLES } from "@/cms/tables";

// Passage du brouillon (DRAFT) à la version en ligne (PUBLISHED), et retour. Tout se fait en SQL,
// en une requête par table : publier trente joueurs prend le même temps qu'en publier un.
// `tx` vient toujours de withAdmin : la base vérifie elle-même les droits.

const name = (identifier) => Prisma.raw(`"${identifier}"`);
const list = (identifiers) => Prisma.raw(identifiers.map((identifier) => `"${identifier}"`).join(", "));
const DRAFT = Prisma.raw(`'DRAFT'::"ContentVersion"`);
const PUBLISHED = Prisma.raw(`'PUBLISHED'::"ContentVersion"`);

// Colonnes copiées d'une version à l'autre.
const STATE = ["version", "hasChanges", "publishedAt"];
function copiedColumns({ model }) {
  const enumName = `${model[0].toUpperCase()}${model.slice(1)}ScalarFieldEnum`;
  return Object.keys(Prisma[enumName]).filter((column) => !STATE.includes(column));
}

const assignments = (columns, source) =>
  Prisma.raw(columns.map((column) => `"${column}" = ${source}."${column}"`).join(", "));

// Publie les brouillons demandés, ou tous ceux qui ont des modifications (ids absent). Renvoie le
// nombre de contenus publiés.
export async function publishRows(tx, table, ids) {
  const columns = copiedColumns(table);
  const updated = columns.filter((column) => column !== "id");
  const target = ids ? Prisma.sql`id = ANY(${ids}::text[])` : Prisma.sql`"hasChanges"`;

  const rows = await tx.$queryRaw`
    WITH source AS (
      UPDATE ${name(table.table)} SET "hasChanges" = false, "publishedAt" = now()
      WHERE version = ${DRAFT} AND ${target}
      RETURNING *
    ), copied AS (
      INSERT INTO ${name(table.table)} (${list(columns)}, version, "hasChanges", "publishedAt")
      SELECT ${list(columns)}, ${PUBLISHED}, false, now() FROM source
      ON CONFLICT (id, version) DO UPDATE
      SET ${assignments(updated, "excluded")}, "hasChanges" = false, "publishedAt" = excluded."publishedAt"
      RETURNING *
    )
    SELECT to_jsonb(copied) AS row FROM copied`;

  // Les visiteurs ne lisent que les médias utilisés par un contenu publié.
  const medias = [...new Set(rows.flatMap(({ row }) => table.medias(row)))];
  if (medias.length > 0) {
    await tx.$executeRaw`UPDATE media SET "isPublic" = true WHERE NOT "isPublic" AND id = ANY(${medias}::text[])`;
  }
  return rows.length;
}

// Retire un contenu du site. Le brouillon reste dans le dashboard.
export async function unpublishRow(tx, table, id) {
  const count = await tx.$executeRaw`
    DELETE FROM ${name(table.table)} WHERE id = ${id} AND version = ${PUBLISHED}`;
  if (count) {
    await tx.$executeRaw`
      UPDATE ${name(table.table)} SET "hasChanges" = true, "publishedAt" = NULL
      WHERE id = ${id} AND version = ${DRAFT}`;
  }
  return count;
}

// Abandonne les modifications : le brouillon redevient identique à la version en ligne.
export function discardRow(tx, table, id) {
  const columns = copiedColumns(table).filter((column) => column !== "id");
  return tx.$executeRaw`
    UPDATE ${name(table.table)} AS draft
    SET ${assignments(columns, "live")}, "hasChanges" = false
    FROM ${name(table.table)} AS live
    WHERE draft.id = ${id} AND draft.version = ${DRAFT} AND live.id = draft.id AND live.version = ${PUBLISHED}`;
}

export function deleteDraft(tx, table, id) {
  return tx.$executeRaw`DELETE FROM ${name(table.table)} WHERE id = ${id} AND version = ${DRAFT}`;
}

// Supprime les deux versions.
export function deleteRow(tx, table, id) {
  return tx.$executeRaw`DELETE FROM ${name(table.table)} WHERE id = ${id}`;
}

// Nouvel ordre, dans l'ordre des identifiants reçus. Seules les lignes déplacées changent.
export function reorderRows(tx, table, ids) {
  return tx.$executeRaw`
    UPDATE ${name(table.table)} AS row SET position = wanted.place::integer - 1, "hasChanges" = true
    FROM unnest(${ids}::text[]) WITH ORDINALITY AS wanted(id, place)
    WHERE row.id = wanted.id AND row.version = ${DRAFT} AND row.position <> wanted.place - 1`;
}

// Vrai s'il reste des contenus d'exemple dans une de ces tables.
export async function hasExamples(tx, tables) {
  const parts = tables.map(({ table }) => Prisma.sql`EXISTS (SELECT 1 FROM ${name(table)} WHERE "isExample")`);
  const [{ found }] = await tx.$queryRaw`SELECT ${Prisma.join(parts, " OR ")} AS found`;
  return found;
}

// Nombre de modifications en attente, par table : { players: 3, ... }.
export async function countPending(tx) {
  const parts = TABLES.map(
    ({ key, table }) => Prisma.sql`
      SELECT ${key}::text AS key, count(*)::integer AS count FROM ${name(table)} WHERE version = ${DRAFT} AND "hasChanges"`,
  );
  const rows = await tx.$queryRaw`${Prisma.join(parts, " UNION ALL ")}`;
  return Object.fromEntries(rows.map(({ key, count }) => [key, count]));
}
