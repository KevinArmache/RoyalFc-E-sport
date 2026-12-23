import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { Jersey } from "@/components/team/jersey";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Un joueur : photo en noir et blanc qui reprend ses couleurs au survol, ou maillot à son numéro.
export function PlayerCard({ player, as: Heading = "h4", sizes, className }) {
  const { name, number, role, photo, isCaptain, isExample } = player;

  return (
    <article
      {...exampleProps(player)}
      data-spotlight=""
      suppressHydrationWarning
      className={cn(
        "group flex aspect-[3/4.1] flex-col justify-between overflow-hidden rounded-lg border border-border bg-card p-4 sm:p-5",
        className,
      )}
    >
      {photo && (
        <>
          <CmsImage
            media={photo}
            alt={photo.alt || `Portrait de ${name}`}
            sizes={sizes}
            className="absolute inset-0 -z-10 size-full object-cover grayscale transition duration-700 ease-expo group-hover:scale-105 group-hover:grayscale-0 pointer-coarse:in-data-revealed:grayscale-0"
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-linear-to-t from-background via-background/75 to-transparent" />
        </>
      )}

      <div className="flex items-start justify-between gap-2">
        {number !== null && photo ? (
          // Noir sur une photo claire, blanc sur une photo sombre, dans les deux thèmes.
          <span className="text-5xl leading-none font-extrabold tracking-tighter text-white tabular-nums mix-blend-difference sm:text-6xl">{number}</span>
        ) : (
          <span />
        )}
        <span className="flex flex-col items-end gap-1.5">
          <ExampleBadge show={isExample} />
          {isCaptain && <Badge>Capitaine</Badge>}
        </span>
      </div>
      {!photo && (
        // Le maillot occupe la hauteur restante : un nom sur deux lignes ne passe jamais dessus.
        <div className="relative my-2 min-h-0 flex-1 sm:my-3">
          <Jersey
            label={number}
            className="absolute inset-0 m-auto h-full max-w-full transition-transform duration-700 ease-spring group-hover:-translate-y-2 group-hover:-rotate-3"
          />
        </div>
      )}
      <div>
        <Heading className="text-lg leading-tight font-extrabold tracking-tight text-balance sm:text-2xl">{name}</Heading>
        {role && <p className="mt-1 text-sm text-muted-foreground">{role}</p>}
      </div>
    </article>
  );
}
