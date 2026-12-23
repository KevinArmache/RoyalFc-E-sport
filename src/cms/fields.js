// Champs des formulaires du dashboard. Une seule description sert à l'affichage (FieldInput), à
// la validation côté serveur (parseValues) et à la recherche des médias utilisés (mediaIds).

import { z } from "zod";
import { zonedToUtc, utcToZoned } from "@/lib/time-zone";
import { isSafeLink, isWebUrl } from "@/cms/links";
import { cleanDocument, documentMediaIds, EMPTY_DOCUMENT } from "@/cms/rich-text";

const field = (type) => (name, label, options = {}) => ({ type, name, label, ...options });

// Options communes : required, hint, when(values) (champ affiché sous condition), initial.
export const f = {
  text: field("text"),
  textarea: field("textarea"),
  number: field("number"),
  boolean: field("boolean"),
  // options : [{ value, label }]
  select: field("select"),
  datetime: field("datetime"),
  date: field("date"),
  url: field("url"),
  // Page du site ou adresse externe.
  link: field("link"),
  email: field("email"),
  // Adresse d'une page, tirée du champ `from` si elle reste vide.
  slug: field("slug"),
  // kind : IMAGE (par défaut) ou VIDEO.
  media: field("media"),
  // to : adresse de la collection reliée (« games »).
  relation: field("relation"),
  // Liste de couples : columns = [{ name, label, type: "text" | "url" | "select", options }]
  list: field("list"),
  richText: field("richText"),
};

export const TEAM_OPTIONS = [
  { value: "FOOTBALL", label: "Football" },
  { value: "ESPORT", label: "E-sport" },
];

const MAX = { text: 160, textarea: 2000, url: 500, link: 500, email: 254, slug: 80 };
const MAX_LIST = 30;

export const maxLength = (spec) => spec.max ?? MAX[spec.type];
export const isVisible = (spec, values) => !spec.when || Boolean(spec.when(values));

export function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX.slug)
    .replace(/-+$/, "");
}

const INITIAL = { boolean: false, list: [], richText: EMPTY_DOCUMENT };
const initialValue = (spec) => spec.initial ?? INITIAL[spec.type] ?? "";

export const initialValues = (fields) =>
  Object.fromEntries(fields.map((spec) => [spec.name, structuredClone(initialValue(spec))]));

// Ligne de la base vers valeurs de formulaire : jamais null, dates dans le fuseau du club.
export function toFormValues(fields, row, timeZone) {
  return Object.fromEntries(
    fields.map((spec) => {
      const value = row[spec.name];
      if (value === null || value === undefined) return [spec.name, structuredClone(initialValue({ ...spec, initial: undefined }))];
      if (spec.type === "datetime") return [spec.name, utcToZoned(value, timeZone)];
      if (spec.type === "date") return [spec.name, utcToZoned(value, timeZone).slice(0, 10)];
      if (spec.type === "number") return [spec.name, String(value)];
      return [spec.name, value];
    }),
  );
}

const text = z.string().trim();

// Vérifie une valeur. Renvoie { value } ou { error }. Vide : null, ou "" si le champ ne peut pas
// être null dans la base (option blank).
function parseField(spec, raw, values, timeZone) {
  const { type, label } = spec;

  if (type === "boolean") return { value: raw === true };

  if (type === "list") {
    const rows = z.array(z.record(z.string(), z.unknown())).max(MAX_LIST).safeParse(raw ?? []);
    if (!rows.success) return { error: `${MAX_LIST} lignes au maximum.` };
    const value = [];
    for (const row of rows.data) {
      const clean = {};
      for (const column of spec.columns) {
        const cell = text.max(column.max ?? (column.type === "url" ? MAX.url : 120)).safeParse(row[column.name] ?? "");
        if (!cell.success) return { error: `« ${column.label} » est trop long.` };
        clean[column.name] = cell.data;
      }
      // Ligne laissée vide : ignorée (une liste de choix n'est jamais vide, elle ne compte pas).
      const typed = spec.columns.filter((column) => column.type !== "select");
      if (typed.every((column) => !clean[column.name])) continue;
      for (const column of spec.columns) {
        const cell = clean[column.name];
        if (!cell) return { error: `Complétez « ${column.label} » sur chaque ligne.` };
        if (column.type === "url" && !isWebUrl(cell)) return { error: `Adresse invalide : ${cell}` };
        if (column.type === "select" && !column.options.some((option) => option.value === cell)) return { error: "Choix invalide." };
      }
      value.push(clean);
    }
    return { value };
  }

  if (type === "richText") {
    const document = cleanDocument(raw);
    return document ? { value: document } : { error: "Ce texte est trop long ou illisible." };
  }

  const parsed = text.safeParse(raw ?? "");
  if (!parsed.success) return { error: "Valeur invalide." };
  let value = parsed.data;

  if (type === "slug") {
    value = slugify(value || String(values[spec.from] ?? ""));
    return value ? { value } : { error: "Indiquez au moins une lettre ou un chiffre." };
  }
  if (!value) {
    if (spec.required) return { error: `Remplissez le champ « ${label} ».` };
    return { value: spec.blank ? "" : null };
  }

  const max = maxLength(spec);
  if (max && value.length > max) return { error: `${max} caractères au maximum.` };

  switch (type) {
    case "number": {
      const number = Number(value);
      const { min = 0, max: highest = 100_000 } = spec;
      if (!Number.isInteger(number)) return { error: "Indiquez un nombre entier." };
      if (number < min || number > highest) return { error: `Indiquez un nombre entre ${min} et ${highest}.` };
      return { value: number };
    }
    case "select":
      return spec.options.some((option) => option.value === value) ? { value } : { error: "Choix invalide." };
    case "date":
    case "datetime": {
      const date = zonedToUtc(type === "date" ? `${value}T12:00` : value, timeZone);
      return date ? { value: date } : { error: "Date invalide." };
    }
    case "url":
      return isWebUrl(value) ? { value } : { error: "Indiquez une adresse complète, par exemple https://exemple.com" };
    case "link":
      return isSafeLink(value)
        ? { value }
        : { error: "Indiquez une page du site (/football) ou une adresse complète (https://...)." };
    case "email":
      return z.email().safeParse(value).success ? { value } : { error: "Adresse e-mail invalide." };
    case "media":
    case "relation":
      return value.length <= 64 ? { value } : { error: "Choix invalide." };
    default:
      return { value };
  }
}

// Valide tout un formulaire. Renvoie { data } ou { errors: { champ: "message" } }. Les champs
// inconnus sont ignorés, les champs masqués par leur condition sont vidés.
export function parseValues(fields, input, { timeZone, refine } = {}) {
  const values = input && typeof input === "object" ? input : {};
  const data = {};
  const errors = {};

  for (const spec of fields) {
    if (!isVisible(spec, values)) {
      data[spec.name] = spec.type === "boolean" ? false : spec.type === "list" ? [] : spec.blank ? "" : null;
      continue;
    }
    const { value, error } = parseField(spec, values[spec.name], values, timeZone);
    if (error) errors[spec.name] = error;
    else data[spec.name] = value;
  }

  if (Object.keys(errors).length === 0) Object.assign(errors, refine?.(data));
  return Object.keys(errors).length > 0 ? { errors } : { data };
}

// Médias utilisés par une ligne : à rendre publics quand elle est publiée.
export function mediaIds(fields, row) {
  return fields.flatMap((spec) => {
    const value = row[spec.name];
    if (!value) return [];
    if (spec.type === "media") return [value];
    if (spec.type === "richText") return documentMediaIds(value);
    return [];
  });
}
