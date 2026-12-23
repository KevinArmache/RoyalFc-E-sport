// Toutes les tables versionnées du site, pour la publication (lib/publish.js). L'ordre compte :
// un contenu est publié après ceux auxquels il est relié.

import { COLLECTIONS, getCollection } from "@/cms/collections";
import { mediaIds } from "@/cms/fields";
import { SECTION_TYPES, SEO_FIELDS } from "@/cms/pages";
import { SETTINGS_FIELDS } from "@/cms/settings";

const FIRST = ["games", "players", "tournaments"];

const collectionTables = [
  ...FIRST.map(getCollection),
  ...COLLECTIONS.filter(({ slug }) => !FIRST.includes(slug)),
].map(({ slug, model, table, label, fields }) => ({
  key: slug,
  model,
  table,
  label,
  href: `/admin/${slug}`,
  medias: (row) => mediaIds(fields, row),
}));

const configTables = [
  {
    key: "pages", model: "pageSection", table: "page_section", label: "Pages", href: "/admin/pages",
    medias: ({ type, content }) => (SECTION_TYPES[type] ? mediaIds(SECTION_TYPES[type].fields, content) : []),
  },
  { key: "menus", model: "menuItem", table: "menu_item", label: "Menus", href: "/admin/menus", medias: () => [] },
  { key: "appearance", model: "themePalette", table: "theme_palette", label: "Apparence", href: "/admin/appearance", medias: () => [] },
  { key: "seo", model: "pageSeo", table: "page_seo", label: "SEO", href: "/admin/seo", medias: (row) => mediaIds(SEO_FIELDS, row) },
  { key: "settings", model: "siteSettings", table: "site_settings", label: "Réglages", href: "/admin/settings", medias: (row) => mediaIds(SETTINGS_FIELDS, row) },
];

export const TABLES = [...collectionTables, ...configTables];
export const getTable = (key) => TABLES.find((table) => table.key === key) ?? null;

// Étiquettes du cache des pages publiques, vidées à la publication.
export const cacheTagOf = (key) => `cms:${key}`;
export const MEDIA_TAG = "cms:media";
