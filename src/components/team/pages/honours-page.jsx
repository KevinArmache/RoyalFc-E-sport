import { EmptyState } from "@/components/site/empty-state";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { TrophyStack } from "@/components/team/trophy-stack";
import { getTrophies } from "@/lib/team-content";

// Palmarès d'une équipe. next : pages proposées ensuite, [{ href, label }].
export async function HonoursPage({ team, next }) {
  const trophies = await getTrophies(team.toUpperCase());

  return (
    <TeamPage team={team} page={`${team}-honours`} crowned>
      {trophies.length === 0 ? (
        <EmptyState title="La couronne attend">Les titres de l&apos;équipe seront affichés ici.</EmptyState>
      ) : (
        <TrophyStack trophies={trophies} as="h2" />
      )}
      <NextPages pages={next} />
    </TeamPage>
  );
}
