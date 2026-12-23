import { JsonLd } from "@/components/json-ld";
import { TournamentList } from "@/components/esport/tournament-list";
import { EmptyState } from "@/components/site/empty-state";
import { MatchRow } from "@/components/team/match-row";
import { NextMatch } from "@/components/team/next-match";
import { NextPages } from "@/components/team/next-pages";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { cmsMetadata, matchesJsonLd, tournamentsJsonLd } from "@/lib/seo";
import { getFixtures, getTournaments } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("esport-tournaments");

export default async function TournamentsPage() {
  const [tournaments, { next, upcoming, results, cancelled }, timeZone] = await Promise.all([
    getTournaments(), getFixtures("ESPORT"), getTimeZone(),
  ]);
  const { ongoing, finished } = tournaments;
  const coming = [...tournaments.upcoming, ...tournaments.cancelled];
  const following = upcoming.filter(({ id }) => id !== next?.id);
  const empty = !next && [ongoing, finished, coming, results, cancelled].every((list) => list.length === 0);

  return (
    <TeamPage team="esport" page="esport-tournaments">
      <JsonLd data={tournamentsJsonLd([...ongoing, ...tournaments.upcoming])} />
      <JsonLd data={matchesJsonLd("esport", upcoming)} />
      {empty && (
        <EmptyState mark="esport" title="Les tournois arrivent">Les prochaines compétitions seront affichées ici dès leur publication.</EmptyState>
      )}
      {next && <NextMatch match={next} team="esport" timeZone={timeZone} as="h2" />}
      {ongoing.length > 0 && (
        <PagePart id="ongoing" title="En ce moment">
          <TournamentList tournaments={ongoing} timeZone={timeZone} as="h3" />
        </PagePart>
      )}
      {coming.length > 0 && (
        <PagePart id="upcoming" title="Prochains tournois" count={tournaments.upcoming.length}>
          <TournamentList tournaments={coming} timeZone={timeZone} as="h3" />
        </PagePart>
      )}
      {(following.length > 0 || cancelled.length > 0) && (
        <PagePart id="matches" title="Matchs à venir">
          <ul className="border-t border-border">
            {[...following, ...cancelled].map((match) => <MatchRow key={match.id} match={match} team="esport" timeZone={timeZone} detailed />)}
          </ul>
        </PagePart>
      )}
      {results.length > 0 && (
        <PagePart id="results" title="Résultats" count={results.length}>
          <ul className="border-t border-border">
            {results.map((match) => <MatchRow key={match.id} match={match} team="esport" timeZone={timeZone} detailed />)}
          </ul>
        </PagePart>
      )}
      {finished.length > 0 && (
        <PagePart id="finished" title="Tournois passés" count={finished.length}>
          <TournamentList tournaments={finished} timeZone={timeZone} as="h3" />
        </PagePart>
      )}
      <NextPages pages={[{ href: "/esport/streams", label: "Les streams" }, { href: "/esport/honours", label: "Le palmarès" }]} />
    </TeamPage>
  );
}
