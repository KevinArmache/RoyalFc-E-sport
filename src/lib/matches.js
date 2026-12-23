// Tri des matchs : à venir, en cours, terminés.

const HOUR = 3_600_000;
// Un match commencé reste « prochain match » le temps d'être joué, même si personne n'a changé son
// état dans le dashboard.
const STILL_ON = 3 * HOUR;

const time = (match) => match.startsAt?.getTime() ?? null;

// matches : lignes de la base, now : date en millisecondes.
export function sortFixtures(matches, now) {
  const live = matches.filter(({ status }) => status === "LIVE");
  const upcoming = matches
    .filter((match) => ["SCHEDULED", "POSTPONED"].includes(match.status) && (time(match) === null || time(match) > now - STILL_ON))
    // Les dates à confirmer passent après les autres.
    .sort((a, b) => (time(a) ?? Infinity) - (time(b) ?? Infinity) || 0);
  const results = matches
    .filter(({ status }) => status === "FINISHED")
    .sort((a, b) => (time(b) ?? 0) - (time(a) ?? 0));
  const cancelled = matches.filter(({ status }) => status === "CANCELLED");

  return {
    next: live[0] ?? upcoming.find(({ status }) => status === "SCHEDULED") ?? upcoming[0] ?? null,
    live,
    upcoming,
    results,
    cancelled,
  };
}

// Issue vue du club : V, N ou D. null sans score.
export function outcome({ scoreFor, scoreAgainst }) {
  if (scoreFor === null || scoreAgainst === null) return null;
  if (scoreFor === scoreAgainst) return { letter: "N", label: "Match nul" };
  return scoreFor > scoreAgainst ? { letter: "V", label: "Victoire" } : { letter: "D", label: "Défaite" };
}

// Ce qui situe un match : jeu, tournoi ou compétition, puis journée ou tour.
export const contextOf = ({ game, tournament, competition, round }) =>
  [game?.name, tournament?.name ?? competition, round].filter(Boolean).join(", ");

// Classements groupés par compétition et par saison, le plus récent d'abord (ordre de la base).
export function groupStandings(rows) {
  const tables = new Map();
  for (const row of rows) {
    const key = `${row.season}|${row.competition}`;
    if (!tables.has(key)) tables.set(key, { key, competition: row.competition, season: row.season, rows: [] });
    tables.get(key).rows.push(row);
  }
  return [...tables.values()];
}

// Extrait d'un classement autour du club : `size` lignes, dont celle du club.
export function standingExtract(rows, size = 5) {
  const club = rows.findIndex(({ isClub }) => isClub);
  if (rows.length <= size || club < size) return rows.slice(0, size);
  const start = Math.min(club - Math.floor(size / 2), rows.length - size);
  return rows.slice(start, start + size);
}

// Une offre accepte des candidatures tant qu'elle est ouverte et que sa date limite n'est pas passée.
export const isOfferOpen = ({ isOpen, closesAt }, now) => isOpen && (!closesAt || closesAt.getTime() > now);
