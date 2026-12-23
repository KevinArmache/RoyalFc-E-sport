import { reveal, revealScale } from "@/components/fx/reveal";
import { SectionButton } from "@/components/site/section-button";
import { CmsImage } from "@/components/team/cms-image";
import { cn } from "@/lib/utils";

// Bloc libre ajouté depuis le dashboard : il recouvre la scène, sans 3D.
export function FreeBlock({ section: { id, content, image }, heading: Heading }) {
  const { eyebrow, title, text, buttonLabel, buttonHref } = content;

  return (
    <section id={id} data-sheet="" className="relative z-20 border-y border-border bg-background">
      <div
        className={cn(
          "mx-auto grid min-h-[80svh] w-full max-w-wide items-center gap-10 px-5 py-20 sm:px-8 lg:px-10",
          image && "lg:grid-cols-2",
        )}
      >
        <div {...reveal} className="flex max-w-3xl flex-col items-start gap-5">
          {eyebrow && <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{eyebrow}</p>}
          <Heading className="text-[clamp(2.25rem,7vw,5.5rem)] leading-[0.95] font-extrabold tracking-tighter text-balance">{title}</Heading>
          {text && <p className="max-w-xl text-base text-pretty whitespace-pre-line text-muted-foreground sm:text-lg">{text}</p>}
          <SectionButton label={buttonLabel} href={buttonHref} />
        </div>
        {image && (
          <CmsImage
            {...revealScale}
            media={image}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="max-h-[75svh] w-full rounded-lg object-cover"
          />
        )}
      </div>
    </section>
  );
}
