import { reveal } from "@/components/fx/reveal";
import { EmptyState } from "@/components/site/empty-state";
import { NextPages } from "@/components/team/next-pages";
import { StandingsTable } from "@/components/team/standings-table";
import { TeamPage } from "@/components/team/team-page";
import { groupStandings } from "@/lib/matches";
import { cmsMetadata } from "@/lib/seo";
import { getStandings } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-standings");

export default async function StandingsPage() {
  const tables = groupStandings(await getStandings());

  return (
    <TeamPage team="football" page="football-standings">
      {tables.length === 0 && (
        <EmptyState mark="football" title="Le classement arrive">Il sera affiché ici dès les premières journées.</EmptyState>
      )}
      {tables.map((table) => (
        <section key={table.key} aria-label={`${table.competition}, ${table.season}`} {...reveal}>
          <StandingsTable table={table} />
        </section>
      ))}
      <NextPages pages={[{ href: "/football/fixtures", label: "Les matchs" }, { href: "/football/honours", label: "Le palmarès" }]} />
    </TeamPage>
  );
}
