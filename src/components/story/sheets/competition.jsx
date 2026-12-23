import { LiveStream } from "@/components/esport/streams";
import { TournamentList } from "@/components/esport/tournament-list";
import { reveal } from "@/components/fx/reveal";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { MatchRow } from "@/components/team/match-row";
import { NextMatch } from "@/components/team/next-match";
import { StandingsTable } from "@/components/team/standings-table";
import { getTimeZone } from "@/lib/content";
import { groupStandings, standingExtract } from "@/lib/matches";
import { getFixtures, getStandings, getStreams, getTournaments } from "@/lib/team-content";
import { cn } from "@/lib/utils";

const RESULTS = 4;
const TOURNAMENTS = 3;

// Après le chapitre Compétition : le prochain match et les derniers résultats, puis le classement au
// football, les tournois et le direct à l'e-sport.
export const competitionBlocks = (team) => (team === "esport" ? esportBlocks() : footballBlocks());

const NextBlock = ({ match, team, timeZone }) => (
  <SheetBlock>
    <NextMatch match={match} team={team} timeZone={timeZone} />
  </SheetBlock>
);

function Results({ results, team, timeZone, href }) {
  return (
    <section aria-labelledby="results-title" {...reveal} className="flex flex-col gap-6">
      <BlockHeader id="results-title" title="Résultats" href={href} linkLabel="Tous les matchs" />
      <ul className="border-t border-border">
        {results.slice(0, RESULTS).map((match) => (
          <MatchRow key={match.id} match={match} team={team} timeZone={timeZone} />
        ))}
      </ul>
    </section>
  );
}

async function footballBlocks() {
  const [{ next, results }, standings, timeZone] = await Promise.all([getFixtures("FOOTBALL"), getStandings(), getTimeZone()]);
  // Une seule compétition ici, celle où le club est classé d'abord. Toutes sont sur la page Classement.
  const tables = groupStandings(standings);
  const table = tables.find(({ rows }) => rows.some(({ isClub }) => isClub)) ?? tables[0];

  return [
    next && <NextBlock key="next" match={next} team="football" timeZone={timeZone} />,
    (results.length > 0 || table) && (
      <div
        key="results"
        className={cn("mx-auto grid w-full max-w-wide gap-16 px-5 pt-4 pb-20 sm:px-8 lg:gap-20 lg:px-10 lg:pb-32", results.length > 0 && table && "xl:grid-cols-2")}
      >
        {results.length > 0 && <Results results={results} team="football" timeZone={timeZone} href="/football/fixtures#results" />}
        {table && (
          <section aria-labelledby="standings-title" {...reveal} className="flex flex-col gap-6">
            <BlockHeader id="standings-title" title="Classement" href="/football/standings" linkLabel="Classement complet" />
            <StandingsTable table={{ ...table, rows: standingExtract(table.rows) }} />
          </section>
        )}
      </div>
    ),
  ].filter(Boolean);
}

async function esportBlocks() {
  const [{ next, results }, { ongoing, upcoming, finished }, { live, upcoming: planned }, timeZone] = await Promise.all([
    getFixtures("ESPORT"), getTournaments(), getStreams(), getTimeZone(),
  ]);
  // Ce qui se joue d'abord. Sans rien à venir, les derniers tournois disputés.
  const coming = [...ongoing, ...upcoming];
  const tournaments = (coming.length > 0 ? coming : finished).slice(0, TOURNAMENTS);
  const stream = live[0] ?? planned[0];

  return [
    next && <NextBlock key="next" match={next} team="esport" timeZone={timeZone} />,
    tournaments.length > 0 && (
      <SheetBlock key="tournaments" labelledBy="tournaments-title">
        <BlockHeader id="tournaments-title" title={coming.length > 0 ? "Les tournois" : "Derniers tournois"} href="/esport/tournaments" linkLabel="Tous les tournois" />
        <TournamentList tournaments={tournaments} timeZone={timeZone} />
      </SheetBlock>
    ),
    results.length > 0 && (
      <div key="results" className="mx-auto w-full max-w-wide px-5 pt-4 pb-16 sm:px-8 sm:pb-20 lg:px-10 lg:pb-28">
        <Results results={results} team="esport" timeZone={timeZone} href="/esport/tournaments#results" />
      </div>
    ),
    stream && (
      <SheetBlock key="stream" labelledBy="stream-title" className="pt-4 sm:pt-4 lg:pt-4">
        <BlockHeader id="stream-title" title={stream.isLive ? "En direct" : "Prochain direct"} href="/esport/streams" linkLabel="Streams et clips" />
        <LiveStream stream={stream} timeZone={timeZone} as="h4" />
      </SheetBlock>
    ),
  ].filter(Boolean);
}
