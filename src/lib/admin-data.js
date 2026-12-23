import "server-only";

import { getCollection } from "@/cms/collections";
import { mediaIds } from "@/cms/fields";
import { mediaSelect } from "@/lib/content";

// Vrai si Vercel Blob est configuré : les envois de fichiers sont proposés.
export const canUpload = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const byId = (medias) => Object.fromEntries(medias.map((media) => [media.id, media]));

// Données dont les champs d'un formulaire ont besoin : choix des relations et médias déjà placés.
// `entries` : [{ fields, row }].
export async function loadFormContext(tx, entries) {
  const fields = entries.flatMap((entry) => entry.fields);
  const targets = [...new Set(fields.filter(({ type }) => type === "relation").map(({ to }) => to))];
  const relations = {};
  for (const slug of targets) {
    const { model } = getCollection(slug);
    const rows = await tx[model].findMany({
      where: { version: "DRAFT" }, select: { id: true, name: true }, orderBy: { name: "asc" },
    });
    relations[slug] = rows.map(({ id, name }) => ({ value: id, label: name }));
  }

  const ids = [...new Set(entries.flatMap(({ fields: list, row }) => (row ? mediaIds(list, row) : [])))];
  const medias = ids.length > 0 ? await tx.media.findMany({ where: { id: { in: ids } }, select: mediaSelect }) : [];
  return { relations, medias: byId(medias), canUpload };
}
