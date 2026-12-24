import { JsonLd } from "@/components/json-ld";
import { PageIntro } from "@/components/site/page-intro";
import { SceneToy } from "@/components/story/scene-toy";
import { Sheet } from "@/components/story/sheet";
import { HeroStill } from "@/components/story/stills";
import { StoryRuntime } from "@/components/story/story-runtime";
import { getPageDefinition } from "@/cms/pages";
import { getPageTexts } from "@/lib/content";
import { breadcrumbJsonLd } from "@/lib/seo";
import { TEAMS } from "@/lib/teams";

// Cadre d'une sous-page d'équipe : le ballon ou la manette en 3D accompagne le titre, puis le contenu
// le recouvre. page : clé de cms/pages.js. crowned : avec la couronne, au palmarès.
export async function TeamPage({ team, page, crowned = false, children }) {
  const { intro } = await getPageTexts(page);
  const { label, path } = getPageDefinition(page);
  const { href, label: teamLabel } = TEAMS[team];

  return (
    <StoryRuntime team={team}>
      <JsonLd data={breadcrumbJsonLd([{ label: teamLabel, path: href }, { label, path }])} />
      <PageIntro
        title={intro.title}
        text={intro.text}
        trail={[{ href, label: teamLabel }]}
        type={crowned ? "crowned" : "page"}
        scene={
          <SceneToy team={team} className="row-start-1 wide:col-start-2">
            <HeroStill team={team} crowned={crowned} />
          </SceneToy>
        }
      />
      <Sheet>
        <div className="mx-auto flex w-full max-w-wide flex-col gap-16 px-5 py-14 sm:px-8 sm:py-20 lg:gap-28 lg:px-10 lg:py-28">{children}</div>
      </Sheet>
    </StoryRuntime>
  );
}

// Partie d'une sous-page, avec son titre.
export function PagePart({ id, title, count, children }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6 sm:gap-8">
      <h2 id={id} className="scroll-mt-24 text-[clamp(1.75rem,5vw,3.5rem)] leading-[0.98] font-extrabold tracking-tighter text-balance first-letter:uppercase">
        {title}
        {count > 0 && (
          <sup className="ml-2 align-super text-[max(0.3em,0.8125rem)] font-bold tracking-normal text-muted-foreground">
            <span className="sr-only">, </span>
            {count}
          </sup>
        )}
      </h2>
      {children}
    </section>
  );
}
