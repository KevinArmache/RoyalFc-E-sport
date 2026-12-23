import { Crest } from "@/components/team/crest";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { Badge } from "@/components/ui/badge";
import { TEAMS } from "@/lib/teams";
import { formatDate, formatTime } from "@/lib/format";
import { outcome } from "@/lib/matches";
import { cn } from "@/lib/utils";

const STATES = { POSTPONED: "Reporté", CANCELLED: "Annulé", LIVE: "En direct" };

// Une ligne du calendrier ou des résultats. team : « football » ou « esport ».
export function MatchRow({ match, team, timeZone, detailed = false }) {
  const { opponentName, opponentLogo, startsAt, status, scoreFor, scoreAgainst, competition, round, venue, isHome } = match;
  const played = scoreFor !== null && scoreAgainst !== null;
  const result = status === "FINISHED" ? outcome(match) : null;
  const club = { name: "Royal FC", score: scoreFor, crest: <Crest team={team} className="size-8 sm:size-10" />, strong: true };
  const rival = {
    name: opponentName,
    score: scoreAgainst,
    crest: <Crest logo={opponentLogo} name={opponentName} sizes="40px" className="size-8 sm:size-10" />,
  };
  // Au football, l'équipe qui reçoit s'écrit en premier.
  const sides = team === "football" && !isHome ? [rival, club] : [club, rival];

  return (
    <li
      {...exampleProps(match)}
      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 border-b border-border py-5 last:border-b-0 md:grid-cols-[11rem_1fr_auto] md:gap-x-8"
    >
      <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground md:col-span-1 md:flex-col md:items-start">
        {startsAt ? (
          <time dateTime={startsAt.toISOString()} className="font-semibold text-foreground">
            {formatDate(startsAt, timeZone)}
            {status !== "FINISHED" && <span className="block max-md:ml-2 max-md:inline">{formatTime(startsAt, timeZone)}</span>}
          </time>
        ) : (
          <span className="font-semibold text-foreground">Date à confirmer</span>
        )}
        {[competition, round].filter(Boolean).length > 0 && <span>{[competition, round].filter(Boolean).join(", ")}</span>}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="sr-only">
          {TEAMS[team].name} contre {opponentName}
          {played && `, score ${scoreFor} à ${scoreAgainst}`}
          {result && `, ${result.label}`}
        </span>
        {sides.map((side) => (
          <div key={side.name} aria-hidden="true" className="flex items-center gap-3">
            {side.crest}
            <span className={cn("min-w-0 flex-1 truncate text-lg tracking-tight sm:text-xl", side.strong ? "font-extrabold" : "font-semibold")}>
              {side.name}
            </span>
            {played && <span className={cn("text-2xl leading-none tabular-nums sm:text-3xl", side.strong ? "font-extrabold" : "font-semibold text-muted-foreground")}>{side.score}</span>}
          </div>
        ))}
      </div>

      <div className="flex flex-col items-end gap-1.5">
        {result && (
          <span
            title={result.label}
            aria-hidden="true"
            className={cn(
              "grid size-11 place-items-center rounded-full border text-base font-extrabold",
              result.letter === "V" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
            )}
          >
            {result.letter}
          </span>
        )}
        {STATES[status] && <Badge variant={status === "LIVE" ? "default" : "secondary"}>{STATES[status]}</Badge>}
        <ExampleBadge show={match.isExample} />
      </div>

      {detailed && (venue || match.details.length > 0 || match.summary) && (
        <div className="col-span-2 flex flex-col gap-2 text-sm md:col-start-2 md:col-end-4">
          {venue && <p className="text-muted-foreground">{venue}</p>}
          {match.details.length > 0 && (
            <dl className="flex flex-wrap gap-x-6 gap-y-1">
              {match.details.map(({ label, value }, index) => (
                <div key={index} className="flex gap-1.5">
                  <dt className="text-muted-foreground">{label} :</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {match.summary && <p className="max-w-prose text-pretty whitespace-pre-line">{match.summary}</p>}
        </div>
      )}
    </li>
  );
}
