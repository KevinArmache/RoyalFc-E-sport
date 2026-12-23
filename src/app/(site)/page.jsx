import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { TeamLogo } from "@/components/site/team-logo";
import { defaultSections } from "@/cms/pages";
import { getSections, getSettings } from "@/lib/content";
import { clubJsonLd, cmsMetadata } from "@/lib/seo";
import { TEAMS } from "@/lib/teams";
import { cn } from "@/lib/utils";

export const generateMetadata = () => cmsMetadata("home");

// Choix de l'équipe : deux moitiés d'écran, côte à côte sur ordinateur, l'une au-dessus de
// l'autre sur téléphone. Le nom du club se lit à cheval sur les deux.
export default async function HomePage() {
  const [[section = defaultSections("home")[0]], { name }] = await Promise.all([getSections("home"), getSettings()]);
  const { footballWord, esportWord, footballButton, esportButton } = section.content;

  return (
    <main id="content" className="flex min-h-dvh flex-col overflow-hidden lg:flex-row">
      <JsonLd data={await clubJsonLd()} />
      <h1 className="sr-only">{name} : choisissez votre équipe</h1>
      <TeamPanel team="football" theme="light" word={footballWord} button={footballButton} />
      <TeamPanel team="esport" theme="dark" word={esportWord} button={esportButton} />
    </main>
  );
}

function TeamPanel({ team, theme, word, button }) {
  const { href, name } = TEAMS[team];
  const first = team === "football";

  return (
    <Link
      href={href}
      aria-label={`Entrer dans la section ${name}`}
      data-section={team}
      data-theme={theme}
      data-spotlight=""
      // Le halo peut suivre la souris avant la fin du chargement (FxRuntime).
      suppressHydrationWarning
      className={cn(
        "group flex min-h-[50dvh] flex-1 basis-0 flex-col items-center justify-center gap-6 overflow-hidden bg-background px-5 text-foreground",
        "transition-[flex-grow] duration-700 ease-expo focus-visible:-outline-offset-8 lg:min-h-dvh lg:hover:grow-[1.4] lg:focus-visible:grow-[1.4]",
        first ? "pt-10 pb-20 lg:pb-10" : "pt-20 pb-10 lg:pt-10",
      )}
    >
      {/* Moitié du nom du club, collée à la ligne de partage. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute text-[clamp(2.75rem,13vw,8.5rem)] leading-none font-extrabold tracking-tighter whitespace-nowrap",
          "lg:top-[7vh] lg:text-[clamp(4rem,8vw,9.5rem)]",
          first ? "bottom-2 text-foreground lg:right-[0.18em] lg:bottom-auto" : "top-2 text-primary-text lg:left-[0.18em]",
        )}
      >
        {word}
      </span>

      <TeamLogo
        team={team}
        className="h-auto max-h-[22dvh] w-auto transition-transform duration-700 ease-expo group-hover:scale-105 lg:mt-[12vh] lg:max-h-[42vh]"
      />
      <span className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold tracking-tight text-primary-foreground transition-shadow duration-300 group-hover:shadow-glow">
        {button}
        <ArrowRightIcon
          aria-hidden="true"
          className="size-5 transition-transform duration-300 group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}
