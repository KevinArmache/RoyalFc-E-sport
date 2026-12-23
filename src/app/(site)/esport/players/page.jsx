import { JsonLd } from "@/components/json-ld";
import { groupByGame, Roster } from "@/components/esport/roster";
import { reveal } from "@/components/fx/reveal";
import { EmptyState } from "@/components/site/empty-state";
import { CmsImage } from "@/components/team/cms-image";
import { exampleProps } from "@/components/team/example-badge";
import { NextPages } from "@/components/team/next-pages";
import { StaffGrid } from "@/components/team/staff-grid";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { cmsMetadata, rosterJsonLd } from "@/lib/seo";
import { getGames, getPlayers, getStaff } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("esport-players");

export default async function PlayersPage() {
  const [players, games, staff] = await Promise.all([getPlayers("ESPORT"), getGames(), getStaff("ESPORT")]);
  const groups = groupByGame(players, games);

  return (
    <TeamPage team="esport" page="esport-players">
      <JsonLd data={rosterJsonLd("esport", players, staff)} />
      {players.length === 0 && staff.length === 0 && (
        <EmptyState mark="esport" title="Les joueurs arrivent">Ils seront présentés ici, jeu par jeu, dès leur publication.</EmptyState>
      )}
      {groups.map((group) => (
        <section key={group.game.id} aria-labelledby={`game-${group.game.id}`} className="flex flex-col gap-8 lg:gap-12">
          <GameBand game={group.game} count={group.players.length} />
          <Roster label={`Joueurs, ${group.game.name}`} groups={[group]} as="h3" detailed />
        </section>
      ))}
      {staff.length > 0 && (
        <PagePart id="staff" title="Le staff" count={staff.length}>
          <StaffGrid staff={staff} as="h3" withBio />
        </PagePart>
      )}
      <NextPages pages={[{ href: "/esport/tournaments", label: "Les tournois" }, { href: "/esport/streams", label: "Les streams" }]} />
    </TeamPage>
  );
}

// Le jeu, en bandeau : son image derrière, son nom en très grand devant.
function GameBand({ game, count }) {
  const { id, name, cover, description } = game;
  return (
    <header
      {...exampleProps(game)}
      {...reveal}
      // L'image reste sombre dans les deux thèmes : le texte y est toujours clair.
      data-section="esport"
      data-theme="dark"
      className="relative isolate flex min-h-64 flex-col justify-end gap-3 overflow-hidden rounded-lg bg-background p-5 text-foreground sm:min-h-96 sm:p-10"
    >
      {cover && (
        <>
          <CmsImage media={cover} alt="" sizes="(min-width: 1920px) 1840px, 100vw" className="absolute inset-0 -z-10 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/50 to-transparent" />
        </>
      )}
      <h2 id={`game-${id}`} className="text-[clamp(2.5rem,10vw,9rem)] leading-[0.88] font-extrabold tracking-tighter text-balance break-words">
        {name}
        <sup className="ml-3 align-super text-[max(0.22em,0.875rem)] font-bold tracking-normal text-primary">
          <span className="sr-only">, </span>
          {count}
        </sup>
      </h2>
      {description && <p className="max-w-2xl text-pretty whitespace-pre-line text-muted-foreground sm:text-lg">{description}</p>}
    </header>
  );
}
