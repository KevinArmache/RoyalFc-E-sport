import { MapPinIcon } from "lucide-react";
import { Countdown } from "@/components/team/countdown";
import { Crest } from "@/components/team/crest";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { Badge } from "@/components/ui/badge";
import { formatDay, formatTime } from "@/lib/format";

// L'affiche du prochain match, ou du match en cours.
export function NextMatch({ match, team, timeZone, as: Heading = "h3" }) {
  const { opponentName, opponentLogo, startsAt, status, competition, round, venue, isHome, scoreFor, scoreAgainst } = match;
  const live = status === "LIVE";
  const club = { name: "Royal FC", crest: <Crest team={team} className="size-[clamp(4.5rem,18vw,13rem)]" /> };
  const rival = {
    name: opponentName,
    crest: <Crest logo={opponentLogo} name={opponentName} sizes="208px" className="size-[clamp(4.5rem,18vw,13rem)]" />,
  };
  const [left, right] = team === "football" && !isHome ? [rival, club] : [club, rival];
  const score = team === "football" && !isHome ? [scoreAgainst, scoreFor] : [scoreFor, scoreAgainst];

  return (
    <article {...exampleProps(match)} className="flex flex-col gap-8 sm:gap-12">
      <div className="flex flex-wrap items-center gap-3">
        <Heading className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">
          {live ? "En ce moment" : "Prochain match"}
        </Heading>
        {live && (
          <Badge className="gap-1.5">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-current" />
            En direct
          </Badge>
        )}
        {status === "POSTPONED" && <Badge variant="secondary">Reporté</Badge>}
        <ExampleBadge show={match.isExample} />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
        <Side {...left} />
        <p className="text-[clamp(2.25rem,10vw,8rem)] leading-none font-extrabold tracking-tighter tabular-nums">
          {live && score[0] !== null ? (
            `${score[0]} - ${score[1]}`
          ) : (
            <>
              <span aria-hidden="true">VS</span>
              <span className="sr-only">contre</span>
            </>
          )}
        </p>
        <Side {...right} />
      </div>

      <div className="grid gap-6 border-t border-border pt-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="flex flex-col gap-1.5">
          <p className="text-xl font-extrabold tracking-tight first-letter:uppercase sm:text-3xl">
            {startsAt ? (
              <time dateTime={startsAt.toISOString()}>
                {formatDay(startsAt, timeZone)}, {formatTime(startsAt, timeZone)}
              </time>
            ) : (
              "Date à confirmer"
            )}
          </p>
          {[competition, round].filter(Boolean).length > 0 && (
            <p className="text-muted-foreground">{[competition, round].filter(Boolean).join(", ")}</p>
          )}
          {venue && (
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
              {venue}
            </p>
          )}
        </div>
        {startsAt && status === "SCHEDULED" && <Countdown target={startsAt.toISOString()} />}
      </div>
    </article>
  );
}

function Side({ name, crest }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 text-center">
      {crest}
      <p className="max-w-full text-base leading-tight font-bold tracking-tight text-balance break-words sm:text-2xl">{name}</p>
    </div>
  );
}
