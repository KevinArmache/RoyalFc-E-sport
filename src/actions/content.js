"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { getCollection } from "@/cms/collections";
import { EXAMPLES } from "@/cms/examples";
import { parseValues } from "@/cms/fields";
import { cacheTagOf, getTable, TABLES } from "@/cms/tables";
import { asAdmin } from "@/lib/admin-action";
import { getTimeZone } from "@/lib/content";
import { countPending, deleteDraft, deleteRow, discardRow, publishRows, reorderRows, unpublishRow } from "@/lib/publish";
import { idSchema } from "@/lib/validation";

const GONE = "Ce contenu n'existe plus. La liste vient d'être mise à jour.";
const UNKNOWN = "Contenu inconnu.";
const CONFLICT =
  "Quelqu'un a modifié ce contenu pendant que vous l'écriviez. Copiez vos changements, puis rechargez la page.";

const saveSchema = z.object({
  id: idSchema.nullable(),
  // Date de la version affichée à l'écran : évite d'écraser le travail d'un autre administrateur.
  updatedAt: z.coerce.date().nullable(),
  publish: z.boolean(),
  isExample: z.boolean(),
});

// Crée ou modifie le brouillon d'un contenu, et le publie si demandé.
export async function saveContentAction(slug, request, values) {
  const collection = getCollection(slug);
  const input = saveSchema.safeParse(request);
  if (!collection || !input.success) return { message: UNKNOWN };

  const { id, updatedAt, publish, isExample } = input.data;
  const { data, errors } = parseValues(collection.fields, values, {
    timeZone: await getTimeZone(),
    refine: collection.refine,
  });
  if (errors) return { errors, message: "Vérifiez les champs signalés." };

  const result = await asAdmin(`enregistrement ${slug}`, async (tx, session) => {
    const now = new Date();
    const row = { ...data, isExample, hasChanges: true, updatedAt: now, updatedById: session.user.id };
    let savedId = id;

    if (id) {
      const { count } = await tx[collection.model].updateMany({ where: { id, version: "DRAFT", updatedAt }, data: row });
      if (!count) {
        const exists = await tx[collection.model].count({ where: { id, version: "DRAFT" } });
        return { message: exists ? CONFLICT : GONE };
      }
    } else {
      const { _max } = await tx[collection.model].aggregate({ where: { version: "DRAFT" }, _max: { position: true } });
      const created = await tx[collection.model].create({
        data: { ...row, version: "DRAFT", position: (_max.position ?? -1) + 1 },
        select: { id: true },
      });
      savedId = created.id;
    }

    if (publish) await publishRows(tx, getTable(slug), [savedId]);
    return { success: publish ? "C'est en ligne." : "Brouillon enregistré.", id: savedId, updatedAt: now.toISOString() };
  });

  if (result.success && publish) updateTag(cacheTagOf(slug));
  else if (result.success) refresh();
  return result;
}

// Actions à un clic, communes à toutes les tables versionnées.
async function changeRow(key, rowId, label, run, { published } = {}) {
  const table = getTable(key);
  const id = idSchema.safeParse(rowId);
  if (!table || !id.success) return { message: UNKNOWN };

  const result = await asAdmin(`${label} ${key}`, async (tx) => ((await run(tx, table, id.data)) ? { success: label } : { message: GONE }));
  if (published && result.success) updateTag(cacheTagOf(key));
  refresh();
  return result;
}

export async function publishAction(key, id) {
  return changeRow(key, id, "C'est en ligne.", (tx, table, row) => publishRows(tx, table, [row]), { published: true });
}

export async function unpublishAction(key, id) {
  if (!getCollection(key)) return { message: UNKNOWN };
  return changeRow(key, id, "Retiré du site. Le brouillon est gardé.", unpublishRow, { published: true });
}

export async function discardAction(key, id) {
  return changeRow(key, id, "Modifications abandonnées.", async (tx, table, row) => {
    if (await discardRow(tx, table, row)) return 1;
    // Réglage jamais publié : sans brouillon, le site et le dashboard reprennent la valeur de départ.
    return getCollection(key) ? 0 : deleteDraft(tx, table, row);
  });
}

export async function deleteContentAction(slug, id) {
  if (!getCollection(slug)) return { message: UNKNOWN };
  return changeRow(slug, id, "Contenu supprimé.", deleteRow, { published: true });
}

export async function reorderAction(key, rowIds) {
  const table = getTable(key);
  const ids = z.array(idSchema).min(1).max(500).safeParse(rowIds);
  if (!table || !ids.success) return { message: UNKNOWN };

  const result = await asAdmin(`ordre ${key}`, async (tx) => {
    await reorderRows(tx, table, ids.data);
    return { success: "Ordre enregistré. Publiez pour le mettre en ligne." };
  });
  refresh();
  return result;
}

// Publie toutes les modifications en attente d'une table, ou du site entier (key absent).
export async function publishAllAction(key) {
  const tables = key ? [getTable(key)] : TABLES;
  if (tables.includes(null)) return { message: UNKNOWN };

  const published = [];
  const result = await asAdmin("publication groupée", async (tx) => {
    let total = 0;
    const pending = await countPending(tx);
    for (const table of tables.filter(({ key: name }) => pending[name])) {
      const count = await publishRows(tx, table);
      if (count) published.push(table.key);
      total += count;
    }
    if (!total) return { message: "Rien à publier : tout est déjà en ligne." };
    return { success: total > 1 ? `${total} modifications sont en ligne.` : "La modification est en ligne." };
  });
  if (result.success) for (const item of published) updateTag(cacheTagOf(item));
  refresh();
  return result;
}

// Contenus d'exemple, clairement nommés comme tels, pour voir le site rempli avant les vrais.
export async function addExamplesAction() {
  const result = await asAdmin("exemples", async (tx, session) => {
    for (const { slug, rows } of EXAMPLES) {
      const { model } = getCollection(slug);
      await tx[model].createMany({
        data: rows.map((row, position) => ({ ...row, position, isExample: true, updatedById: session.user.id })),
        skipDuplicates: true,
      });
    }
    return { success: "Exemples ajoutés en brouillon. Ils ne sont pas encore sur le site." };
  });
  refresh();
  return result;
}

export async function deleteExamplesAction() {
  const slugs = EXAMPLES.map(({ slug }) => slug).reverse();
  const result = await asAdmin("retrait des exemples", async (tx) => {
    let total = 0;
    // À l'envers : un jeu ne part qu'après les joueurs et les tournois qui s'y rattachent.
    for (const slug of slugs) {
      const { count } = await tx[getCollection(slug).model].deleteMany({ where: { isExample: true, version: "DRAFT" } });
      total += count;
      await tx[getCollection(slug).model].deleteMany({ where: { isExample: true } });
    }
    return total ? { success: "Exemples supprimés." } : { message: "Il n'y a plus d'exemple." };
  });
  if (result.success) for (const slug of slugs) updateTag(cacheTagOf(slug));
  refresh();
  return result;
}
