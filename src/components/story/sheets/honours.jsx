import { ClipWall } from "@/components/esport/clip-wall";
import { reveal } from "@/components/fx/reveal";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { ExpandingGallery } from "@/components/team/expanding-gallery";
import { NewsCard } from "@/components/team/news-card";
import { TrophyStack } from "@/components/team/trophy-stack";
import { clipItem } from "@/lib/clips";
import { getTimeZone } from "@/lib/content";
import { getClips, getGallery, getNews, getTrophies } from "@/lib/team-content";
import { cn } from "@/lib/utils";

const TROPHIES = 5;
const PICTURES = 6;
const CLIPS = 5;

// Les trophées, les clips (e-sport), la galerie et les actualités, après le chapitre Palmarès.
export async function honoursBlocks(team) {
  const id = team.toUpperCase();
  const [trophies, clips, gallery, news, timeZone] = await Promise.all([
    getTrophies(id), team === "esport" ? getClips() : [], getGallery(id), getNews(id), getTimeZone(),
  ]);
  const pictures = gallery.filter(({ media }) => media.kind === "IMAGE");

  return [
    trophies.length > 0 && (
      <SheetBlock key="trophies" labelledBy="trophies-title">
        <BlockHeader
          id="trophies-title"
          title="Les trophées"
          count={trophies.length}
          href={`/${team}/honours`}
          linkLabel="Tout le palmarès"
        />
        <TrophyStack trophies={trophies.slice(0, TROPHIES)} />
      </SheetBlock>
    ),
    clips.length > 0 && (
      <SheetBlock key="clips" labelledBy="clips-title">
        <BlockHeader id="clips-title" title="Les clips" count={clips.length} href="/esport/streams#clips" linkLabel="Tous les clips" />
        <ClipWall clips={clips.slice(0, CLIPS).map(clipItem)} />
      </SheetBlock>
    ),
    pictures.length > 0 && (
      <SheetBlock key="gallery" labelledBy="gallery-title">
        <BlockHeader id="gallery-title" title="En images" href={`/${team}/gallery`} linkLabel="Toute la galerie" />
        <ExpandingGallery pictures={pictures.slice(0, PICTURES)} />
      </SheetBlock>
    ),
    news.length > 0 && (
      <SheetBlock key="news" labelledBy="news-title">
        <BlockHeader id="news-title" title="Actualités" href={`/${team}/news`} linkLabel="Toutes les actualités" />
        <div className={cn("grid gap-4 sm:gap-5", news.length > 1 && "lg:grid-cols-[1.5fr_1fr]")}>
          <div {...reveal}>
            <NewsCard article={news[0]} team={team} timeZone={timeZone} large />
          </div>
          {news.length > 1 && (
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-1">
              {news.slice(1, 3).map((article) => (
                <div key={article.id} {...reveal}>
                  <NewsCard article={article} team={team} timeZone={timeZone} />
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetBlock>
    ),
  ].filter(Boolean);
}
