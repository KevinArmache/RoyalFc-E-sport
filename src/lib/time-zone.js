// Conversion entre une date de la base (UTC) et l'heure locale du club, telle qu'elle se saisit
// dans un champ « datetime-local » : 2026-12-23T18:30.

export const DEFAULT_TIME_ZONE = "Africa/Kinshasa";

export function isTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function utcToZoned(date, timeZone = DEFAULT_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(date));
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get("year").padStart(4, "0")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

// Renvoie null si la date n'existe pas (30 février, texte libre...).
export function zonedToUtc(local, timeZone = DEFAULT_TIME_ZONE) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  const wanted = Date.parse(`${local}:00Z`);
  if (Number.isNaN(wanted) || new Date(wanted).toISOString().slice(0, 16) !== local) return null;

  // Le décalage du fuseau dépend de la date : estimé une fois, puis corrigé une fois (changement
  // d'heure).
  let guess = wanted;
  for (let pass = 0; pass < 2; pass += 1) {
    guess += wanted - Date.parse(`${utcToZoned(guess, timeZone)}:00Z`);
  }
  return new Date(guess);
}
