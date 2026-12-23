import { EmptyState } from "@/components/site/empty-state";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { TrophyStack } from "@/components/team/trophy-stack";
import { cmsMetadata } from "@/lib/seo";
import { getTrophies } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-honours");

export default async function HonoursPage() {
  const trophies = await getTrophies("FOOTBALL");

  return (
    <TeamPage team="football" page="football-honours" crowned>
      {trophies.length === 0 ? (
        <EmptyState title="La couronne attend">Les titres de l&apos;équipe seront affichés ici.</EmptyState>
      ) : (
        <TrophyStack trophies={trophies} as="h2" />
      )}
      <NextPages pages={[{ href: "/football/gallery", label: "La galerie" }, { href: "/football/news", label: "Les actualités" }]} />
    </TeamPage>
  );
}
