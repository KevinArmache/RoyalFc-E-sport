import { AmbientBackground } from "@/components/fx/ambient-background";
import { SplitWords } from "@/components/fx/split-words";
import { TeamLogo } from "@/components/site/team-logo";
import { SectionButton } from "@/components/site/section-button";
import { TEAMS } from "@/lib/teams";

// Ouverture d'une section. Le logo tient la place de la scène 3D. content : textes du dashboard.
export function TeamHero({ team, content }) {
  return (
    <section className="relative isolate -mt-header overflow-hidden pt-header">
      <AmbientBackground />
      <div className="mx-auto grid min-h-[calc(100svh-var(--spacing-header))] w-full max-w-wide items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:px-10">
        <div className="order-2 flex flex-col gap-6 text-center lg:order-1 lg:text-left">
          <h1 className="text-[clamp(3rem,12vw,9.5rem)] leading-[0.92] font-extrabold tracking-tighter text-balance">
            <SplitWords text={content.title} />{" "}
            {content.accent && (
              <span className="block text-primary-text">
                <SplitWords text={content.accent} delay={160} />
              </span>
            )}
          </h1>
          {content.text && (
            <p className="mx-auto max-w-xl animate-rise-in text-base text-pretty whitespace-pre-line text-muted-foreground [animation-delay:400ms] sm:text-lg lg:mx-0">
              {content.text}
            </p>
          )}
          <SectionButton
            label={content.buttonLabel}
            href={content.buttonHref}
            className="animate-rise-in self-center [animation-delay:550ms] lg:self-start"
          />
        </div>
        <div className="order-1 flex animate-rise-in justify-center lg:order-2">
          <TeamLogo
            team={team}
            alt={`Logo de ${TEAMS[team].name}`}
            className="h-auto max-h-[38svh] w-auto animate-float lg:max-h-[68svh]"
          />
        </div>
      </div>
    </section>
  );
}
