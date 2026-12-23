"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { parseValues } from "@/cms/fields";
import { defaultMenuItems, getMenuDefinition, MENU_ITEM_FIELDS } from "@/cms/menus";
import { defaultSections, getPageDefinition, SECTION_TYPES, SEO_FIELDS } from "@/cms/pages";
import { checkContrast, COLOR_TOKENS, getPalette, isColor } from "@/cms/palettes";
import { refineSettings, SETTINGS_FIELDS } from "@/cms/settings";
import { cacheTagOf, getTable } from "@/cms/tables";
import { asAdmin } from "@/lib/admin-action";
import { getTimeZone } from "@/lib/content";
import { deleteRow, publishRows, reorderRows } from "@/lib/publish";
import { idSchema } from "@/lib/validation";

// Pages, menus, couleurs, SEO et réglages.

const UNKNOWN = "Élément inconnu. Rechargez la page.";
const CONFLICT =
  "Quelqu'un a modifié cet écran en même temps que vous. Copiez vos changements, puis rechargez la page.";
const CHECK = "Vérifiez les champs signalés.";

// Page dont les sections se déplacent, se masquent et s'ajoutent.
const isOpenPage = (page) => getPageDefinition(page) && !getPageDefinition(page).fixed;

const requestSchema = z.object({ updatedAt: z.coerce.date().nullable(), publish: z.boolean() });

// Copie dans la base les valeurs de départ d'une page ou d'un menu, à sa première modification.
// Les deux versions sont créées : le site ne change pas.
async function materialize(model, where, rows) {
  if (await model.count({ where })) return;
  const saved = rows.map((row) => ({ ...row, hasChanges: false, publishedAt: new Date() }));
  await model.createMany({
    data: [...saved.map((row) => ({ ...row, version: "DRAFT" })), ...saved.map((row) => ({ ...row, version: "PUBLISHED" }))],
    skipDuplicates: true,
  });
}

const ensureSections = (tx, page) => materialize(tx.pageSection, { page }, defaultSections(page));
const ensureMenu = (tx, menu) => materialize(tx.menuItem, { menu }, defaultMenuItems(menu));

// Enregistre un brouillon, sauf si quelqu'un l'a changé depuis l'affichage. `create` : ligne
// complète à créer quand elle n'existe pas encore.
async function writeDraft(tx, session, key, { id, updatedAt, data, create }, publish) {
  const table = getTable(key);
  const model = tx[table.model];
  const now = new Date();
  const row = { ...data, hasChanges: true, updatedAt: now, updatedById: session.user.id };

  if (updatedAt) {
    const { count } = await model.updateMany({ where: { id, version: "DRAFT", updatedAt }, data: row });
    if (!count) return { message: CONFLICT };
  } else {
    // Rien dans la base au moment de l'affichage. Une ligne créée entre-temps n'est pas écrasée.
    const { count } = await model.createMany({ data: [{ ...create, ...row, id, version: "DRAFT" }], skipDuplicates: true });
    if (!count) return { message: CONFLICT };
  }
  if (publish) await publishRows(tx, table, [id]);
  return { success: publish ? "C'est en ligne." : "Brouillon enregistré.", updatedAt: now.toISOString() };
}

function finish(key, result, published) {
  if (published && result.success) updateTag(cacheTagOf(key));
  refresh();
  return result;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

export async function saveSectionAction(page, sectionId, request, values) {
  const input = requestSchema.safeParse(request);
  const id = idSchema.safeParse(sectionId);
  if (!getPageDefinition(page) || !input.success || !id.success) return { message: UNKNOWN };
  const { updatedAt, publish } = input.data;
  const timeZone = await getTimeZone();

  const result = await asAdmin("section", async (tx, session) => {
    await ensureSections(tx, page);
    const section = await tx.pageSection.findFirst({ where: { id: id.data, page, version: "DRAFT" } });
    if (!section) return { message: UNKNOWN };
    const { data, errors } = parseValues(SECTION_TYPES[section.type].fields, values, { timeZone });
    if (errors) return { errors, message: CHECK };
    // Section tout juste copiée des valeurs de départ : sa date n'était pas encore connue.
    const expected = updatedAt ?? (section.updatedById ? null : section.updatedAt);
    return expected
      ? writeDraft(tx, session, "pages", { id: section.id, updatedAt: expected, data: { content: data } }, publish)
      : { message: CONFLICT };
  });
  return finish("pages", result, publish);
}

export async function setSectionVisibleAction(page, sectionId, visible) {
  const id = idSchema.safeParse(sectionId);
  if (!isOpenPage(page) || !id.success) return { message: UNKNOWN };

  return finish("pages", await asAdmin("visibilité", async (tx) => {
    await ensureSections(tx, page);
    // En SQL pour ne pas toucher updatedAt : un texte en cours d'écriture reste enregistrable.
    const count = await tx.$executeRaw`
      UPDATE page_section SET visible = ${visible === true}, "hasChanges" = true
      WHERE id = ${id.data} AND page = ${page} AND version = 'DRAFT'`;
    if (!count) return { message: UNKNOWN };
    return { success: `${visible ? "Section affichée" : "Section masquée"}. Publiez pour l'appliquer au site.` };
  }));
}

export async function reorderSectionsAction(page, ids) {
  const list = z.array(idSchema).min(1).max(100).safeParse(ids);
  if (!isOpenPage(page) || !list.success) return { message: UNKNOWN };

  return finish("pages", await asAdmin("ordre des sections", async (tx) => {
    await ensureSections(tx, page);
    await reorderRows(tx, getTable("pages"), list.data);
    return { success: "Ordre enregistré. Publiez pour l'appliquer au site." };
  }));
}

export async function addSectionAction(page) {
  if (!isOpenPage(page)) return { message: UNKNOWN };

  return finish("pages", await asAdmin("nouveau bloc", async (tx, session) => {
    await ensureSections(tx, page);
    const position = await tx.pageSection.count({ where: { page, version: "DRAFT" } });
    if (position >= 30) return { message: "Cette page a déjà 30 sections." };
    await tx.pageSection.create({
      data: {
        page, type: "text", position, version: "DRAFT", updatedById: session.user.id,
        content: { eyebrow: "", title: "Nouveau bloc", text: "", image: null, buttonLabel: "", buttonHref: "" },
      },
    });
    return { success: "Bloc ajouté en bas de la page, en brouillon." };
  }));
}

export async function deleteSectionAction(sectionId) {
  const id = idSchema.safeParse(sectionId);
  if (!id.success) return { message: UNKNOWN };

  return finish("pages", await asAdmin("suppression de bloc", async (tx) => {
    const section = await tx.pageSection.findFirst({ where: { id: id.data, version: "DRAFT" }, select: { type: true } });
    if (!SECTION_TYPES[section?.type]?.free) return { message: "Cette section ne se supprime pas, mais vous pouvez la masquer." };
    await deleteRow(tx, getTable("pages"), id.data);
    return { success: "Bloc supprimé." };
  }), true);
}

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

export async function saveMenuItemAction(menu, itemId, request, values) {
  const input = requestSchema.safeParse(request);
  if (!getMenuDefinition(menu) || !input.success || (itemId !== null && !idSchema.safeParse(itemId).success)) {
    return { message: UNKNOWN };
  }
  const { data, errors } = parseValues(MENU_ITEM_FIELDS, values);
  if (errors) return { errors, message: CHECK };
  const { updatedAt, publish } = input.data;

  const result = await asAdmin("menu", async (tx, session) => {
    await ensureMenu(tx, menu);
    if (itemId === null) {
      const position = await tx.menuItem.count({ where: { menu, version: "DRAFT" } });
      if (position >= 12) return { message: "Un menu contient 12 liens au maximum." };
      const { id } = await tx.menuItem.create({
        data: { ...data, menu, position, version: "DRAFT", updatedById: session.user.id },
        select: { id: true },
      });
      if (publish) await publishRows(tx, getTable("menus"), [id]);
      return { success: publish ? "C'est en ligne." : "Lien ajouté en brouillon." };
    }
    const item = await tx.menuItem.findFirst({ where: { id: itemId, menu, version: "DRAFT" } });
    if (!item) return { message: UNKNOWN };
    const expected = updatedAt ?? (item.updatedById ? null : item.updatedAt);
    return expected
      ? writeDraft(tx, session, "menus", { id: item.id, updatedAt: expected, data }, publish)
      : { message: CONFLICT };
  });
  return finish("menus", result, publish);
}

export async function reorderMenuAction(menu, ids) {
  const list = z.array(idSchema).min(1).max(50).safeParse(ids);
  if (!getMenuDefinition(menu) || !list.success) return { message: UNKNOWN };

  return finish("menus", await asAdmin("ordre du menu", async (tx) => {
    await ensureMenu(tx, menu);
    await reorderRows(tx, getTable("menus"), list.data);
    return { success: "Ordre enregistré. Publiez pour l'appliquer au site." };
  }));
}

export async function deleteMenuItemAction(menu, itemId) {
  const id = idSchema.safeParse(itemId);
  if (!getMenuDefinition(menu) || !id.success) return { message: UNKNOWN };

  return finish("menus", await asAdmin("suppression de lien", async (tx) => {
    await ensureMenu(tx, menu);
    // Sans aucune ligne, le menu reprendrait ses liens de départ.
    if ((await tx.menuItem.count({ where: { menu, version: "DRAFT" } })) <= 1) {
      return { message: "Un menu garde au moins un lien. Masquez celui-ci si vous n'en voulez pas." };
    }
    const count = await tx.menuItem.count({ where: { id: id.data, menu } });
    if (!count) return { message: UNKNOWN };
    await deleteRow(tx, getTable("menus"), id.data);
    return { success: "Lien supprimé." };
  }), true);
}

// ---------------------------------------------------------------------------
// Couleurs, SEO, réglages
// ---------------------------------------------------------------------------

export async function savePaletteAction(paletteId, request, colors) {
  const palette = getPalette(paletteId);
  const input = requestSchema.safeParse(request);
  if (!palette || !input.success) return { message: UNKNOWN };

  const values = Object.fromEntries(COLOR_TOKENS.map(({ name }) => [name, String(colors?.[name] ?? "").toLowerCase()]));
  if (!Object.values(values).every(isColor)) return { message: "Une couleur est invalide. Format attendu : #ffc93c." };
  const unreadable = checkContrast(values).filter(({ ok }) => !ok);
  if (unreadable.length > 0) {
    return { message: `Trop peu lisible : ${unreadable.map(({ label }) => label.toLowerCase()).join(", ")}.` };
  }

  const { updatedAt, publish } = input.data;
  const { team, mode } = palette;
  const result = await asAdmin("couleurs", (tx, session) =>
    writeDraft(tx, session, "appearance", { id: palette.id, updatedAt, data: { colors: values }, create: { team, mode } }, publish),
  );
  return finish("appearance", result, publish);
}

export async function saveSeoAction(page, request, values) {
  const input = requestSchema.safeParse(request);
  if (!getPageDefinition(page) || !input.success) return { message: UNKNOWN };
  const { data, errors } = parseValues(SEO_FIELDS, values);
  if (errors) return { errors, message: CHECK };

  const { updatedAt, publish } = input.data;
  const result = await asAdmin("seo", (tx, session) =>
    writeDraft(tx, session, "seo", { id: page, updatedAt, data, create: { page } }, publish),
  );
  return finish("seo", result, publish);
}

export async function saveSettingsAction(request, values) {
  const input = requestSchema.safeParse(request);
  if (!input.success) return { message: UNKNOWN };
  const { data, errors } = parseValues(SETTINGS_FIELDS, values, { refine: refineSettings });
  if (errors) return { errors, message: CHECK };

  const { updatedAt, publish } = input.data;
  const result = await asAdmin("réglages", (tx, session) =>
    writeDraft(tx, session, "settings", { id: "site", updatedAt, data }, publish),
  );
  return finish("settings", result, publish);
}
