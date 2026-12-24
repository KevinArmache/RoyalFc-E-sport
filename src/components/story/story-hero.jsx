import { SplitWords } from "@/components/fx/split-words";
import { SectionButton } from "@/components/site/section-button";
import { SceneToy } from "@/components/story/scene-toy";
import { HeroStill } from "@/components/story/stills";

// Ouverture : le titre en très grand, le ballon ou la manette passe devant. content : textes du
// dashboard. Le texte est écrit en premier et chacun a sa case : si la page s'affiche avant d'être
// arrivée en entier, rien ne change de place ensuite.
export function StoryHero({ team, content }) {
  return (
    <section data-chapter="hero" className="relative isolate-auto -mt-header h-svh min-h-[34rem] overflow-clip">
      <div className="mx-auto grid h-full w-full max-w-wide grid-rows-[1fr_auto] px-5 pt-header pb-[max(1.5rem,4svh)] sm:px-8 wide:grid-cols-[1.15fr_1fr] wide:grid-rows-1 wide:items-center lg:px-10">
        <div data-lift="" className="row-start-2 flex flex-col gap-5 text-center wide:row-start-1 wide:gap-7 wide:text-left">
          <h1 className="text-[clamp(3.25rem,15.5vw,7rem)] leading-[0.88] font-extrabold tracking-tighter wide:text-[clamp(4rem,min(12.4vw,26svh),15rem)]">
            <SplitWords text={content.title} />{" "}
            {content.accent && (
              <span className="block text-primary-text">
                <SplitWords text={content.accent} delay={160} />
              </span>
            )}
          </h1>
          {content.text && (
            <p className="relative z-20 mx-auto max-w-md animate-rise-in text-base text-pretty whitespace-pre-line text-muted-foreground [animation-delay:400ms] sm:text-lg wide:mx-0">
              {content.text}
            </p>
          )}
          <SectionButton
            label={content.buttonLabel}
            href={content.buttonHref}
            className="z-20 animate-rise-in self-center [animation-delay:550ms] wide:self-start"
          />
        </div>
        <SceneToy team={team} className="row-start-1 wide:col-start-2">
          <HeroStill team={team} />
        </SceneToy>
      </div>
    </section>
  );
}
