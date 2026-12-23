import { reveal } from "@/components/fx/reveal";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { MatchRow } from "@/components/team/match-row";
import { NextMatch } from "@/components/team/next-match";
import { StandingsTable } from "@/components/team/standings-table";
import { getTimeZone } from "@/lib/content";
import { groupStandings, standingExtract } from "@/lib/matches";
import { getFixtures, getStandings } from "@/lib/team-content";
import { cn } from "@/lib/utils";

const RESULTS = 4;

// Le prochain match, les derniers résultats et le classement, après le chapitre Compétition.
export async function competitionBlocks(team) {
  const [{ next, results }, standings, timeZone] = await Promise.all([
    getFixtures(team.toUpperCase()),
    team === "football" ? getStandings() : [],
    getTimeZone(),
  ]);
  // Une seule compétition ici, celle où le club est classé d'abord. Toutes sont sur la page Classement.
  const tables = groupStandings(standings);
  const table = tables.find(({ rows }) => rows.some(({ isClub }) => isClub)) ?? tables[0];

  return [
    next && (
      <SheetBlock key="next">
        <NextMatch match={next} team={team} timeZone={timeZone} />
      </SheetBlock>
    ),
    (results.length > 0 || table) && (
      <div
        key="results"
        className={cn("mx-auto grid w-full max-w-wide gap-16 px-5 pt-4 pb-20 sm:px-8 lg:gap-20 lg:px-10 lg:pb-32", results.length > 0 && table && "xl:grid-cols-2")}
      >
        {results.length > 0 && (
          <section aria-labelledby="results-title" {...reveal} className="flex flex-col gap-6">
            <BlockHeader id="results-title" title="Résultats" href={`/${team}/fixtures#results`} linkLabel="Tous les matchs" />
            <ul className="border-t border-border">
              {results.slice(0, RESULTS).map((match) => (
                <MatchRow key={match.id} match={match} team={team} timeZone={timeZone} />
              ))}
            </ul>
          </section>
        )}
        {table && (
          <section aria-labelledby="standings-title" {...reveal} className="flex flex-col gap-6">
            <BlockHeader id="standings-title" title="Classement" href={`/${team}/standings`} linkLabel="Classement complet" />
            <StandingsTable table={{ ...table, rows: standingExtract(table.rows) }} />
          </section>
        )}
      </div>
    ),
  ].filter(Boolean);
}
