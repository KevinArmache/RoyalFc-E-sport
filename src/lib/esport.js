// Tri des tournois et des streams, selon l'heure qu'il est.

const DAY = 86_400_000;

const time = (date) => date?.getTime() ?? null;
const soonest = (a, b) => (time(a.startsAt) ?? Infinity) - (time(b.startsAt) ?? Infinity) || 0;
const latest = (a, b) => (time(b.endsAt ?? b.startsAt) ?? 0) - (time(a.endsAt ?? a.startsAt) ?? 0);

// L'état vient du dashboard. Les dates le corrigent quand personne ne l'a changé à temps.
function stateOf({ status, startsAt, endsAt }, now) {
  if (status === "CANCELLED" || status === "FINISHED") return status;
  const end = time(endsAt ?? startsAt);
  if (end !== null && end + DAY < now) return "FINISHED";
  return status === "UPCOMING" && endsAt && time(startsAt) !== null && time(startsAt) <= now ? "ONGOING" : status;
}

// tournaments : lignes de la base, now : date en millisecondes.
export function sortTournaments(tournaments, now) {
  const rows = tournaments.map((tournament) => ({ ...tournament, status: stateOf(tournament, now) }));
  const keep = (status, order) => rows.filter((row) => row.status === status).sort(order);
  return {
    ongoing: keep("ONGOING", soonest),
    upcoming: keep("UPCOMING", soonest),
    finished: keep("FINISHED", latest),
    cancelled: keep("CANCELLED", soonest),
  };
}

// Directs en cours, directs annoncés, puis les chaînes à suivre.
export function sortStreams(streams, now) {
  const live = streams.filter(({ isLive }) => isLive);
  const planned = ({ isLive, startsAt }) => !isLive && startsAt && time(startsAt) > now;
  return {
    live,
    upcoming: streams.filter(planned).sort(soonest),
    channels: streams.filter((stream) => !stream.isLive && !planned(stream)),
  };
}
