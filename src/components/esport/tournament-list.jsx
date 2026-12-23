import { ArrowUpRightIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { Badge } from "@/components/ui/badge";
import { isWebUrl } from "@/cms/links";
import { formatRange } from "@/lib/format";
import { cn } from "@/lib/utils";

// Tournois, en grandes lignes. Celle qui a un site s'ouvre d'un appui, comme les offres.
export function TournamentList({ tournaments, timeZone, as: Heading = "h4" }) {
  return (
    <ul className="border-t border-border">
      {tournaments.map((tournament) => {
        const { id, name, game, organizer, startsAt, endsAt, location, status, result, url, isExample } = tournament;
        const linked = isWebUrl(url ?? "");
        return (
          <li key={id} {...exampleProps(tournament)} {...reveal} className="group relative isolate border-b border-border">
            {linked && (
              <span aria-hidden="true" className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-primary transition-transform duration-500 ease-expo group-hover:scale-y-100 group-has-focus-visible:scale-y-100" />
            )}
            <div
              className={cn(
                "grid gap-x-8 gap-y-3 py-7 sm:py-9 lg:grid-cols-[15rem_1fr_auto] lg:items-center",
                linked &&
                  "transition-[padding,color] duration-500 ease-expo group-hover:px-4 group-hover:text-primary-foreground group-has-focus-visible:px-4 group-has-focus-visible:text-primary-foreground sm:group-hover:px-8 sm:group-has-focus-visible:px-8",
              )}
            >
              <p className="flex flex-wrap gap-x-3 text-sm font-semibold sm:text-base lg:flex-col">
                {startsAt ? <time dateTime={startsAt.toISOString()}>{formatRange(startsAt, endsAt, timeZone)}</time> : "Dates à confirmer"}
                {location && <span className="opacity-70">{location}</span>}
              </p>
              <div className="flex min-w-0 flex-col gap-2">
                <Heading className="text-[clamp(1.75rem,5.5vw,4rem)] leading-none font-extrabold tracking-tighter text-balance break-words">
                  {linked ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0 focus-visible:outline-none">
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </Heading>
                <p className="text-sm font-semibold opacity-75 sm:text-base">
                  {[game.name, organizer && `organisé par ${organizer}`].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                {status === "ONGOING" && (
                  <Badge className="group-hover:bg-primary-foreground group-hover:text-primary">
                    <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-current" />
                    En cours
                  </Badge>
                )}
                {status === "CANCELLED" && <Badge variant="secondary">Annulé</Badge>}
                {result && <span className="text-xl font-extrabold tracking-tight sm:text-3xl">{result}</span>}
                <ExampleBadge show={isExample} className={linked && "group-hover:border-current group-hover:text-current"} />
                {linked && <ArrowUpRightIcon aria-hidden="true" strokeWidth={1.5} className="size-8 transition-transform duration-500 ease-expo group-hover:translate-x-1 group-hover:-translate-y-1 sm:size-10" />}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
