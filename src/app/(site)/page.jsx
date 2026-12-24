import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { SplitWords } from "@/components/fx/split-words";
import { JsonLd } from "@/components/json-ld";
import { Entrance } from "@/components/site/entrance";
import { SeamLine } from "@/components/site/seam-line";
import { TeamLogo } from "@/components/site/team-logo";
import { HeroStill } from "@/components/story/stills";
import { defaultSections } from "@/cms/pages";
import { getSections, getSettings } from "@/lib/content";
import { clubJsonLd, cmsMetadata } from "@/lib/seo";
import { TEAMS } from "@/lib/teams";
import { cn } from "@/lib/utils";

export const generateMetadata = () => cmsMetadata("home");

// Page d'entrée : un seul objet au milieu de l'écran, ballon d'un côté de la ligne et manette de
// l'autre. Le côté choisi envahit l'écran, et son objet part prendre sa place dans la section.
export default async function HomePage() {
  const [[section = defaultSections("home")[0]], { name }] = await Promise.all([getSections("home"), getSettings()]);
  const { footballWord, esportWord, footballButton, esportButton } = section.content;
  // Les deux mots gardent la même taille : celle où le plus long tient de son côté.
  const letters = Math.max(footballWord.length, esportWord.length, 6);

  return (
    <main id="content">
      <JsonLd data={await clubJsonLd()} />
      <h1 className="sr-only">{name} : choisissez votre équipe</h1>
      <Entrance>
        <TeamPanel team="football" theme="light" word={footballWord} button={footballButton} letters={letters} />
        <TeamPanel team="esport" theme="dark" word={esportWord} button={esportButton} letters={letters} />
        <SeamLine className="absolute inset-0 z-20" />
      </Entrance>
    </main>
  );
}

// Chaque équipe occupe tout l'écran, l'e-sport par-dessus le football, découpé par la ligne. La découpe
// change à chaque image : elle a son propre bloc, pour ne pas recalculer les couleurs avec elle.
function TeamPanel({ team, theme, word, button, letters }) {
  const { href, name } = TEAMS[team];
  const first = team === "football";

  const panel = (
    <Link
      href={href}
      draggable={false}
      data-section={team}
      data-theme={theme}
      data-spotlight=""
      // Le halo peut suivre la souris avant la fin du chargement (FxRuntime).
      suppressHydrationWarning
      className="group absolute inset-0 overflow-clip bg-background text-foreground transition-colors duration-500 outline-none select-none"
    >
      <span
        className={cn(
          "absolute inset-0 flex flex-col gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 wide:justify-between lg:px-10 lg:py-8",
          "transition-[opacity,translate] duration-500 ease-expo",
          first
            ? "group-data-leaving/entrance:-translate-y-10 group-data-leaving/entrance:opacity-0"
            : "flex-col-reverse items-end group-data-leaving/entrance:translate-y-10 group-data-leaving/entrance:opacity-0",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "leading-[0.88] font-extrabold tracking-tighter whitespace-nowrap",
            "text-[length:min(calc(186vw/var(--letters)),16svh)] wide:text-[length:min(calc(96vw/var(--letters)),27svh)]",
            !first && "text-primary-text",
          )}
          style={{ "--letters": letters }}
        >
          <SplitWords text={word} delay={first ? 0 : 160} />
        </span>
        <span className={cn("flex animate-rise-in items-center gap-4 [animation-delay:450ms]", !first && "flex-row-reverse")}>
          <TeamLogo team={team} className="h-16 w-auto sm:h-20 lg:h-24" />
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold tracking-tight text-primary-foreground outline-offset-4 outline-primary transition-shadow duration-300 group-hover:shadow-glow group-focus-visible:outline-2">
            {button}
            <span className="sr-only"> : entrer dans la section {name}</span>
            <ArrowRightIcon aria-hidden="true" className="size-5 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </span>
      </span>
      <span
        data-seam-anchor=""
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 block aspect-square w-[min(76vw,36dvh)] -translate-1/2 wide:w-[min(44vw,66dvh)]"
      >
        <HeroStill team={team} />
      </span>
    </Link>
  );
  return first ? panel : <div data-side={team} className="absolute inset-0">{panel}</div>;
}
