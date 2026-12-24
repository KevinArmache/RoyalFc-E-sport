import { SectionButton } from "@/components/site/section-button";
import { ChapterStill } from "@/components/story/stills";
import { splitIdeas } from "@/lib/ideas";
import { cn } from "@/lib/utils";

// Mise en page de chaque chapitre : côté du texte sur un écran large (la scène occupe l'autre), et
// longueur de défilement laissée à l'action en 3D une fois le texte lu. Les poses de three/football et
// three/esport suivent ces choix.
const LAYOUTS = {
  football: {
    origins: { side: "left", action: "h-[150svh]" },
    training: { side: "right", action: "h-[70svh]" },
    competition: { side: "left", action: "h-[270svh]" },
    honours: { side: "left", action: "h-[210svh]", invert: true },
    join: { side: "left", action: "h-[60svh]" },
  },
  esport: {
    origins: { side: "right", action: "h-[160svh]" },
    training: { side: "left", action: "h-[110svh]" },
    competition: { side: "right", action: "h-[270svh]" },
    honours: { side: "left", action: "h-[190svh]" },
    join: { side: "left", action: "h-[170svh]" },
  },
};

export const isInverted = (team, type) => Boolean(LAYOUTS[team][type].invert);

// Un chapitre : le titre, puis une idée par écran, puis l'action. children : son contenu (effectif,
// matchs...), qui vient recouvrir la scène.
export function Chapter({ team, section: { type, content }, heading: Heading, children }) {
  const { eyebrow, title, text, buttonLabel, buttonHref, shout } = content;
  const { side, action, invert } = LAYOUTS[team][type];
  const ideas = splitIdeas(text);
  const button = <SectionButton label={buttonLabel} href={buttonHref} />;

  return (
    <section id={type} className={cn("relative", invert && "fx-invert bg-background text-foreground")}>
      <div data-chapter={type} className="relative motion-reduce:wide:flex motion-reduce:wide:min-h-[85svh] motion-reduce:wide:items-center">
        <ChapterStill team={team} type={type} side={side} />
        <div data-read="" className="motion-reduce:w-full">
          <Step kind="title" side={side}>
            {eyebrow && <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{eyebrow}</p>}
            <Heading
              className={cn(
                "font-extrabold tracking-tighter text-balance",
                title.length > 42
                  ? "text-[clamp(2.25rem,9vw,4.5rem)] wide:text-[clamp(2.5rem,min(5vw,11svh),6rem)]"
                  : "text-[clamp(2.75rem,12.5vw,6rem)] wide:text-[clamp(3rem,min(7.4vw,15svh),9rem)]",
                "leading-[0.94]",
              )}
            >
              <Words text={title} />
            </Heading>
            {ideas.length === 0 && button}
          </Step>
          {ideas.map((idea, index) => (
            <Step key={index} kind="idea" side={side}>
              <p
                className={cn(
                  "font-semibold tracking-tight text-pretty",
                  idea.length > 110
                    ? "text-[clamp(1.25rem,5.2vw,2rem)] wide:text-[clamp(1.375rem,min(2.5vw,5svh),2.75rem)]"
                    : "text-[clamp(1.5rem,6.8vw,2.75rem)] wide:text-[clamp(1.75rem,min(3.4vw,7svh),3.75rem)]",
                  "leading-[1.16]",
                )}
              >
                <Words text={idea} />
              </p>
              {index === ideas.length - 1 && button}
            </Step>
          ))}
        </div>
        {/* Sans scène 3D, il n'y a pas d'action à montrer. */}
        <div data-action="" aria-hidden="true" className={cn("relative motion-reduce:hidden no-stage:hidden", action)}>
          {shout && <Shout word={shout} />}
        </div>
      </div>
      {children}
    </section>
  );
}

// Un écran de texte. Il reste en place un moment pendant que la scène avance.
function Step({ kind, side, children }) {
  return (
    <div data-step={kind} className="h-[135svh] motion-reduce:h-auto">
      <div className="pointer-events-none sticky top-0 z-20 mx-auto flex h-svh w-full max-w-wide items-end px-5 pb-[9svh] motion-reduce:static motion-reduce:h-auto motion-reduce:py-12 sm:px-8 wide:items-center wide:pb-0 lg:px-10">
        <div
          data-step-text=""
          className={cn(
            "pointer-events-auto flex w-full max-w-xl flex-col items-start gap-5 wide:w-[44%] wide:max-w-none",
            side === "right" && "wide:ml-auto",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

// Le cri du but ou de la victoire, en géant, une fois l'écran envahi. Ses 134svh commencent à 84 % de
// l'action (voir competition dans les poses de three/football et three/esport).
function Shout({ word }) {
  return (
    <div data-shout-zone="" className="fx-invert pointer-events-none absolute inset-x-0 bottom-0 h-[134svh]">
      <div className="sticky top-0 z-20 grid h-svh place-items-center overflow-clip">
        <p
          data-shout=""
          className="leading-none font-extrabold tracking-tighter whitespace-nowrap text-foreground opacity-0"
          style={{ fontSize: `min(${Math.round(190 / Math.max(word.length, 4))}vw, 60svh)` }}
        >
          {word}
        </p>
      </div>
    </div>
  );
}

// Mots séparés, pour les faire apparaître au rythme du défilement. Une espace insécable ne sépare rien.
function Words({ text }) {
  return text.split(/[ \n\r\t]+/).flatMap((word, index) => [
    index > 0 && " ",
    <span key={index} data-word="" className="inline-block">
      {word}
    </span>,
  ]);
}
