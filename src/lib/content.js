import "server-only";

import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { defaultMenuItems } from "@/cms/menus";
import { defaultSections, getPageDefinition, SECTION_TYPES } from "@/cms/pages";
import { palettesCss } from "@/cms/palettes";
import { DEFAULT_SETTINGS } from "@/cms/settings";
import { cacheTagOf, MEDIA_TAG } from "@/cms/tables";
import { db } from "@/lib/db";
import { getSession, withAdmin } from "@/lib/dal";
import { frenchSpaces } from "@/lib/typography";

// Contenus affichés sur le site. Un visiteur reçoit la version publiée, gardée en cache jusqu'à la
// prochaine publication. En aperçu, un administrateur reçoit les brouillons, lus à chaque visite
// avec sa propre session : le mode aperçu seul ne donne accès à rien.

export const mediaSelect = { id: true, url: true, alt: true, width: true, height: true, kind: true, mimeType: true, posterUrl: true };

// Session de l'administrateur si l'aperçu est actif, sinon null.
export const getPreviewSession = cache(async () => {
  const { isEnabled } = await draftMode();
  return isEnabled ? getSession() : null;
});

// Version publiée pour un visiteur, brouillon pour un administrateur en aperçu.
async function readRaw(published, draft) {
  const session = await getPreviewSession();
  return session ? withAdmin(session, draft) : published();
}

// Les textes saisis dans le dashboard sont gardés tels quels : la typographie s'ajoute à l'affichage.
export const read = async (published, draft) => frenchSpaces(await readRaw(published, draft));

// ---------------------------------------------------------------------------
// Lecture : `client` est la base vue par un visiteur, ou une transaction d'administrateur.
// Sans ligne dans la base, les valeurs de départ s'appliquent.
// ---------------------------------------------------------------------------

export async function loadSections(client, version, page) {
  const saved = await client.pageSection.findMany({ where: { version, page }, orderBy: [{ position: "asc" }, { id: "asc" }] });
  const rows = saved.length > 0 ? saved : defaultSections(page);
  const defaults = getPageDefinition(page).sections;
  const sections = rows
    .filter(({ type }) => SECTION_TYPES[type])
    .map((row) => ({ ...row, content: { ...defaults[row.type], ...row.content } }));

  const ids = [...new Set(sections.map(({ content }) => content.image).filter(Boolean))];
  const medias = ids.length > 0 ? await client.media.findMany({ where: { id: { in: ids } }, select: mediaSelect }) : [];
  return sections.map((section) => ({ ...section, image: medias.find(({ id }) => id === section.content.image) ?? null }));
}

export async function loadMenu(client, version, menu) {
  const rows = await client.menuItem.findMany({ where: { version, menu }, orderBy: [{ position: "asc" }, { id: "asc" }] });
  return rows.length > 0 ? rows : defaultMenuItems(menu);
}

export async function loadSeo(client, version, page) {
  const row = await client.pageSeo.findUnique({
    where: { version_page: { version, page } },
    include: { ogImage: { select: mediaSelect } },
  });
  return { ogImageId: null, ogImage: null, noindex: false, ...getPageDefinition(page).seo, ...row };
}

export async function loadSettings(client, version) {
  const media = { select: mediaSelect };
  const row = await client.siteSettings.findUnique({
    where: { id_version: { id: "site", version } },
    include: { footballLogo: media, footballLogoDark: media, esportLogo: media, esportLogoLight: media },
  });
  return { ...DEFAULT_SETTINGS, ...row };
}

const loadPalettes = (client, version) =>
  client.themePalette.findMany({ where: { version }, select: { team: true, mode: true, colors: true } });

// ---------------------------------------------------------------------------
// Version publiée, en cache
// ---------------------------------------------------------------------------

async function publishedSections(page) {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("pages"), MEDIA_TAG);
  return loadSections(db, "PUBLISHED", page);
}

async function publishedMenu(menu) {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("menus"));
  return loadMenu(db, "PUBLISHED", menu);
}

export async function publishedSeo(page) {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("seo"), MEDIA_TAG);
  return loadSeo(db, "PUBLISHED", page);
}

export async function publishedSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("settings"), MEDIA_TAG);
  return loadSettings(db, "PUBLISHED");
}

async function publishedPalettes() {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("appearance"));
  return loadPalettes(db, "PUBLISHED");
}

// ---------------------------------------------------------------------------
// Pour les pages du site
// ---------------------------------------------------------------------------

const getAllSections = cache((page) =>
  read(() => publishedSections(page), (tx) => loadSections(tx, "DRAFT", page)),
);

export const getSections = async (page) => (await getAllSections(page)).filter(({ visible }) => visible);

// Textes d'une page aux sections fixes, rangés par type : { intro: { title, text } }.
export const getPageTexts = async (page) => ({
  ...getPageDefinition(page).sections,
  ...Object.fromEntries((await getAllSections(page)).map(({ type, content }) => [type, content])),
});

export const getMenu = cache(async (menu) => {
  const items = await read(() => publishedMenu(menu), (tx) => loadMenu(tx, "DRAFT", menu));
  return items.filter(({ visible }) => visible);
});

export const getSeo = cache((page) => read(() => publishedSeo(page), (tx) => loadSeo(tx, "DRAFT", page)));

export const getSettings = cache(() => read(publishedSettings, (tx) => loadSettings(tx, "DRAFT")));

export const getPalettesCss = cache(async () =>
  palettesCss(await readRaw(publishedPalettes, (tx) => loadPalettes(tx, "DRAFT"))),
);

// Fuseau du club, pour les dates du dashboard.
export const getTimeZone = async () => (await publishedSettings()).timezone;
