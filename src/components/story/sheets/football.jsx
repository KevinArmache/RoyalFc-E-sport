import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { galleryBlock, joinBlocks, newsBlock, nextBlock, Results, staffBlock, trophiesBlock } from "@/components/story/sheets/shared";
import { BlockHeader } from "@/components/team/block-header";
import { PlayerCard } from "@/components/team/player-card";
import { StandingsTable } from "@/components/team/standings-table";
import { getTimeZone } from "@/lib/content";
import { groupStandings, standingExtract } from "@/lib/matches";
import { getFixtures, getGallery, getNews, getPlayers, getStaff, getStandings, getTrophies } from "@/lib/team-content";
import { cn } from "@/lib/utils";

// Contenu qui suit chaque chapitre du football, par type de chapitre (voir Story). Les blocs de l'autre
// équipe ont leur propre fichier : le navigateur ne télécharge que le code de la page où il est.
export const footballSheets = {
  // L'effectif en bande, puis le staff.
  async training() {
    const [players, staff] = await Promise.all([getPlayers("FOOTBALL"), getStaff("FOOTBALL")]);
    return [players.length > 0 && <SquadStrip key="squad" players={players} href="/football/squad" />, staffBlock(staff)];
  },

  // Le prochain match, puis les derniers résultats et le classement.
  async competition() {
    const [{ next, results }, standings, timeZone] = await Promise.all([getFixtures("FOOTBALL"), getStandings(), getTimeZone()]);
    // Une seule compétition ici, celle où le club est classé d'abord. Toutes sont sur la page Classement.
    const tables = groupStandings(standings);
    const table = tables.find(({ rows }) => rows.some(({ isClub }) => isClub)) ?? tables[0];

    return [
      nextBlock(next, "football", timeZone),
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
    ];
  },

  async honours() {
    const [trophies, gallery, news, timeZone] = await Promise.all([getTrophies("FOOTBALL"), getGallery("FOOTBALL"), getNews("FOOTBALL"), getTimeZone()]);
    return [trophiesBlock(trophies, "football"), galleryBlock(gallery, "football"), newsBlock(news, "football", timeZone)];
  },

  join: () => joinBlocks("football"),
};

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
          <ul data-strip-track="" className="flex w-max gap-3 px-5 sm:gap-4 sm:px-8 lg:px-10 pinned:will-change-transform">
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
