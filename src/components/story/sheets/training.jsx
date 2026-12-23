import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { groupByGame, Roster } from "@/components/esport/roster";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { PlayerCard } from "@/components/team/player-card";
import { StaffGrid } from "@/components/team/staff-grid";
import { getGames, getPlayers, getStaff } from "@/lib/team-content";

// Les joueurs et le staff, après le chapitre Entraînement : l'effectif de football en bande, ou
// l'écran de choix du joueur, classé par jeu.
export async function trainingBlocks(team) {
  const id = team.toUpperCase();
  const esport = team === "esport";
  const [players, staff, games] = await Promise.all([getPlayers(id), getStaff(id), esport ? getGames() : []]);
  return [
    players.length > 0 && !esport && <SquadStrip key="squad" players={players} href="/football/squad" />,
    players.length > 0 && esport && (
      <SheetBlock key="players" labelledBy="players-title">
        <BlockHeader id="players-title" title="Choisissez votre joueur" count={players.length} href="/esport/players" linkLabel="Tous les joueurs" />
        <Roster label="Joueurs de l'équipe" groups={groupByGame(players, games)} />
      </SheetBlock>
    ),
    staff.length > 0 && (
      <SheetBlock key="staff" labelledBy="staff-title" className="pt-4 sm:pt-4 lg:pt-4">
        <BlockHeader id="staff-title" title="Le staff" />
        <StaffGrid staff={staff} />
      </SheetBlock>
    ),
  ].filter(Boolean);
}

// La bande défile de côté pendant que la page descend (data-strip, scroll-effects.js). Au doigt ou
// sans animation, elle se fait glisser comme une liste ordinaire. Variante `pinned` : elle reste à
// l'écran sur une hauteur qui se déduit du nombre de cartes, connue dès le premier affichage.
function SquadStrip({ players, href }) {
  return (
    <section
      data-strip=""
      aria-labelledby="squad-title"
      className="relative pinned:h-[calc(100svh+max(0px,var(--cards)*(min(64svh,36rem)*3/4.1+1rem)+4rem-100vw))]"
      style={{ "--cards": players.length + 1 }}
    >
      <div className="flex flex-col gap-8 overflow-x-clip py-16 pinned:sticky pinned:top-0 pinned:h-svh pinned:justify-center pinned:py-6 sm:py-20 lg:gap-10">
        <BlockHeader
          id="squad-title"
          title="L'effectif"
          count={players.length}
          href={href}
          linkLabel="Tous les joueurs"
          className="mx-auto w-full max-w-wide px-5 sm:px-8 lg:px-10"
        />
        <div
          data-strip-view=""
          role="region"
          aria-label="Joueurs, à faire défiler de côté"
          tabIndex={0}
          className="snap-x snap-proximity scroll-px-5 overflow-x-auto [scrollbar-width:none] pinned:snap-none pinned:overflow-visible sm:scroll-px-8 lg:scroll-px-10"
        >
          <ul data-strip-track="" className="flex w-max gap-3 px-5 will-change-transform sm:gap-4 sm:px-8 lg:px-10">
            {players.map((player) => (
              <li key={player.id} className="w-[min(72vw,18.5rem)] snap-start pinned:h-[min(64svh,36rem)] pinned:w-auto">
                <PlayerCard player={player} sizes="(min-width: 1024px) 28rem, 72vw" className="h-full" />
              </li>
            ))}
            <li className="w-[min(72vw,18.5rem)] snap-start pinned:h-[min(64svh,36rem)] pinned:w-auto">
              <Link
                href={href}
                className="group flex aspect-[3/4.1] h-full flex-col justify-between rounded-lg bg-primary p-5 text-primary-foreground sm:p-6"
              >
                <ArrowRightIcon aria-hidden="true" className="size-14 self-end transition-transform duration-500 ease-expo group-hover:translate-x-2" strokeWidth={1.5} />
                <span className="text-3xl leading-none font-extrabold tracking-tighter text-balance sm:text-4xl">Voir l&apos;équipe au complet</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
