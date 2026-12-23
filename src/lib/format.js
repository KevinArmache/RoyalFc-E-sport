import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";

// Dates affichées dans le fuseau du club, quel que soit celui du serveur.
export const formatDate = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone }).format(date);

export const formatDateTime = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone }).format(date);

// « samedi 10 janvier 2027 »
export const formatDay = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(date);

// « Du 12 au 14 mars 2027 », ou « 12 mars 2027 » pour un seul jour.
export function formatRange(start, end, timeZone = DEFAULT_TIME_ZONE) {
  const day = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone });
  if (!end || day.format(start) === day.format(end)) return day.format(start);
  return `Du ${day.formatRange(start, end).replace(/\s*[\u2013-]\s*/, " au ")}`;
}

// « 16:00 »
export const formatTime = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone }).format(date);

// « janvier 2027 », pour grouper un calendrier par mois.
export const formatMonth = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone }).format(date);
