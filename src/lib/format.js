import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";

// Dates affichées dans le fuseau du club, quel que soit celui du serveur.
export const formatDate = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone }).format(date);

export const formatDateTime = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone }).format(date);

// « samedi 10 janvier 2027 »
export const formatDay = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(date);

// « 16:00 »
export const formatTime = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone }).format(date);

// « janvier 2027 », pour grouper un calendrier par mois.
export const formatMonth = (date, timeZone = DEFAULT_TIME_ZONE) =>
  new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone }).format(date);
