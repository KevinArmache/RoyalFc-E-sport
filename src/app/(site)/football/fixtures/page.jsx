import { JsonLd } from "@/components/json-ld";
import { EmptyState } from "@/components/site/empty-state";
import { MatchRow } from "@/components/team/match-row";
import { NextMatch } from "@/components/team/next-match";
import { NextPages } from "@/components/team/next-pages";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { formatMonth } from "@/lib/format";
import { cmsMetadata, matchesJsonLd } from "@/lib/seo";
import { getFixtures } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-fixtures");

export default async function FixturesPage() {
  const [{ next, upcoming, results, cancelled }, timeZone] = await Promise.all([getFixtures("FOOTBALL"), getTimeZone()]);
  const following = upcoming.filter(({ id }) => id !== next?.id);
  const months = Map.groupBy(following, ({ startsAt }) => (startsAt ? formatMonth(startsAt, timeZone) : "Date à confirmer"));
  const empty = !next && results.length === 0 && cancelled.length === 0;

  return (
    <TeamPage team="football" page="football-fixtures">
      <JsonLd data={matchesJsonLd("football", upcoming)} />
      {empty && (
        <EmptyState mark="football" title="Le calendrier arrive">Les matchs seront affichés ici dès leur publication.</EmptyState>
      )}
      {next && <NextMatch match={next} team="football" timeZone={timeZone} as="h2" />}
      {following.length > 0 && (
        <PagePart id="upcoming" title="À venir">
          <div className="flex flex-col gap-10">
            {[...months].map(([month, matches]) => (
              <section key={month} aria-label={month} className="flex flex-col gap-2">
                <h3 className="text-sm font-bold tracking-[0.2em] text-primary-text uppercase">{month}</h3>
                <ul className="border-t border-border">
                  {matches.map((match) => <MatchRow key={match.id} match={match} team="football" timeZone={timeZone} detailed />)}
                </ul>
              </section>
            ))}
          </div>
        </PagePart>
      )}
      {results.length > 0 && (
        <PagePart id="results" title="Résultats" count={results.length}>
          <ul className="border-t border-border">
            {results.map((match) => <MatchRow key={match.id} match={match} team="football" timeZone={timeZone} detailed />)}
          </ul>
        </PagePart>
      )}
      {cancelled.length > 0 && (
        <PagePart id="cancelled" title="Matchs annulés">
          <ul className="border-t border-border">
            {cancelled.map((match) => <MatchRow key={match.id} match={match} team="football" timeZone={timeZone} />)}
          </ul>
        </PagePart>
      )}
      <NextPages pages={[{ href: "/football/standings", label: "Le classement" }, { href: "/football/squad", label: "L'effectif" }]} />
    </TeamPage>
  );
}
