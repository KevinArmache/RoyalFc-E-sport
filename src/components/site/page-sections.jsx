import Image from "next/image";
import { reveal, revealScale } from "@/components/fx/reveal";
import { SectionButton } from "@/components/site/section-button";
import { TeamHero } from "@/components/site/team-hero";
import { getSections } from "@/lib/content";
import { cn } from "@/lib/utils";

// Les écrans d'une page, dans l'ordre et avec les textes réglés dans le dashboard.
export async function PageSections({ team }) {
  const sections = await getSections(team);
  // Sans ouverture affichée, le premier chapitre porte le titre de la page.
  const hasHero = sections.some(({ type }) => type === "hero");

  return sections.map((section, index) =>
    section.type === "hero" ? (
      <TeamHero key={section.id} team={team} content={section.content} />
    ) : (
      <Chapter key={section.id} section={section} heading={!hasHero && index === 0 ? "h1" : "h2"} flipped={index % 2 === 0} />
    ),
  );
}

function Chapter({ section: { id, type, content, image }, heading: Heading, flipped }) {
  const { eyebrow, title, text, buttonLabel, buttonHref } = content;

  return (
    <section id={type === "text" ? id : type} className="scroll-mt-header border-t border-border">
      <div
        className={cn(
          "mx-auto grid min-h-[80svh] w-full max-w-wide items-center gap-10 px-5 py-16 sm:px-8 lg:px-10",
          image && "lg:grid-cols-2",
        )}
      >
        <div {...reveal} className={cn("flex max-w-3xl flex-col items-start gap-5", image && flipped && "lg:order-2")}>
          {eyebrow && <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{eyebrow}</p>}
          <Heading className="text-[clamp(2.25rem,7vw,5.5rem)] leading-[0.95] font-extrabold tracking-tighter text-balance">{title}</Heading>
          {text && <p className="max-w-xl text-base text-pretty whitespace-pre-line text-muted-foreground sm:text-lg">{text}</p>}
          <SectionButton label={buttonLabel} href={buttonHref} />
        </div>
        {image && (
          <Image
            {...revealScale}
            src={image.url}
            alt={image.alt}
            width={image.width ?? 1200}
            height={image.height ?? 900}
            sizes="(min-width: 1024px) 50vw, 100vw"
            unoptimized={image.mimeType === "image/svg+xml"}
            className="max-h-[75svh] w-full rounded-lg object-cover"
          />
        )}
      </div>
    </section>
  );
}
