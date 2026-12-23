import { Chapter, isInverted } from "@/components/story/chapter";
import { FreeBlock } from "@/components/story/free-block";
import { Sheet, StoryPicture } from "@/components/story/sheet";
import { competitionBlocks } from "@/components/story/sheets/competition";
import { honoursBlocks } from "@/components/story/sheets/honours";
import { joinBlocks } from "@/components/story/sheets/join";
import { trainingBlocks } from "@/components/story/sheets/training";
import { StoryHero } from "@/components/story/story-hero";
import { StoryRuntime } from "@/components/story/story-runtime";
import { SECTION_TYPES } from "@/cms/pages";
import { getSections } from "@/lib/content";

// Contenu qui suit chaque chapitre. Chaque fonction renvoie une liste de blocs, vide tant que rien
// n'est publié : la page ne montre alors que l'histoire.
const BLOCKS = { training: trainingBlocks, competition: competitionBlocks, honours: honoursBlocks, join: joinBlocks };

// La page d'une équipe, racontée en chapitres : la scène 3D suit le défilement, les textes et leur
// ordre viennent du dashboard.
export async function Story({ team }) {
  const sections = await getSections(team);
  // Sans ouverture affichée, la première section porte le titre de la page.
  const hasHero = sections.some(({ type }) => type === "hero");
  const training = sections.find(({ type }) => type === "training");
  const chapters = sections
    .filter(({ type }) => type !== "hero" && type !== "text")
    .map(({ type, content }) => ({ id: type, label: content.eyebrow || SECTION_TYPES[type].label }));

  return (
    <StoryRuntime team={team} word={training?.content.eyebrow} chapters={chapters}>
      {sections.map((section, index) => {
        const heading = !hasHero && index === 0 ? "h1" : "h2";
        if (section.type === "hero") return <StoryHero key={section.id} team={team} content={section.content} />;
        if (section.type === "text") return <FreeBlock key={section.id} section={section} heading={heading} />;
        return (
          <Chapter key={section.id} team={team} section={section} heading={heading}>
            <ChapterSheet team={team} type={section.type} image={section.image} />
          </Chapter>
        );
      })}
    </StoryRuntime>
  );
}

async function ChapterSheet({ team, type, image }) {
  const blocks = (await BLOCKS[type]?.(team)) ?? [];
  if (!image && blocks.length === 0) return null;
  // Après le but ou le coup final, l'encre ou l'ambre a envahi l'écran : la feuille des matchs garde
  // ce fond.
  const invert = type === "competition" || isInverted(team, type);
  return (
    <Sheet invert={invert}>
      {image && <StoryPicture media={image} />}
      {blocks}
    </Sheet>
  );
}
