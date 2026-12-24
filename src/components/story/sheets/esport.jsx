import { ClipWall } from "@/components/esport/clip-wall";
import { groupByGame, Roster } from "@/components/esport/roster";
import { LiveStream } from "@/components/esport/streams";
import { TournamentList } from "@/components/esport/tournament-list";
import { SheetBlock } from "@/components/story/sheet";
import { galleryBlock, joinBlocks, newsBlock, nextBlock, Results, staffBlock, trophiesBlock } from "@/components/story/sheets/shared";
import { BlockHeader } from "@/components/team/block-header";
import { clipItem } from "@/lib/clips";
import { getTimeZone } from "@/lib/content";
import {
  getClips, getFixtures, getGallery, getGames, getNews, getPlayers, getStaff, getStreams, getTournaments, getTrophies,
} from "@/lib/team-content";

const TOURNAMENTS = 3;
const CLIPS = 5;

// Contenu qui suit chaque chapitre de l'e-sport, par type de chapitre (voir Story).
export const esportSheets = {
  // L'écran de choix du joueur, classé par jeu, puis le staff.
  async training() {
    const [players, staff, games] = await Promise.all([getPlayers("ESPORT"), getStaff("ESPORT"), getGames()]);
    return [
      players.length > 0 && (
        <SheetBlock key="players" labelledBy="players-title">
          <BlockHeader id="players-title" title="Choisissez votre joueur" count={players.length} href="/esport/players" linkLabel="Tous les joueurs" />
          <Roster label="Joueurs de l'équipe" groups={groupByGame(players, games)} />
        </SheetBlock>
      ),
      staffBlock(staff),
    ];
  },

  // Le prochain match, les tournois, les derniers résultats et le direct.
  async competition() {
    const [{ next, results }, { ongoing, upcoming, finished }, { live, upcoming: planned }, timeZone] = await Promise.all([
      getFixtures("ESPORT"), getTournaments(), getStreams(), getTimeZone(),
    ]);
    // Ce qui se joue d'abord. Sans rien à venir, les derniers tournois disputés.
    const coming = [...ongoing, ...upcoming];
    const tournaments = (coming.length > 0 ? coming : finished).slice(0, TOURNAMENTS);
    const stream = live[0] ?? planned[0];

    return [
      nextBlock(next, "esport", timeZone),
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
    ];
  },

  async honours() {
    const [trophies, clips, gallery, news, timeZone] = await Promise.all([
      getTrophies("ESPORT"), getClips(), getGallery("ESPORT"), getNews("ESPORT"), getTimeZone(),
    ]);
    return [
      trophiesBlock(trophies, "esport"),
      clips.length > 0 && (
        <SheetBlock key="clips" labelledBy="clips-title">
          <BlockHeader id="clips-title" title="Les clips" count={clips.length} href="/esport/streams#clips" linkLabel="Tous les clips" />
          <ClipWall clips={clips.slice(0, CLIPS).map(clipItem)} />
        </SheetBlock>
      ),
      galleryBlock(gallery, "esport"),
      newsBlock(news, "esport", timeZone),
    ];
  },

  join: () => joinBlocks("esport"),
};
