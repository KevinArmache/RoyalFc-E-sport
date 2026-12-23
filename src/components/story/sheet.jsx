import { CmsImage } from "@/components/team/cms-image";
import { cn } from "@/lib/utils";

// Feuille de contenu : elle glisse par-dessus la scène 3D à la fin d'un chapitre.
export function Sheet({ invert = false, className, children }) {
  return (
    <div
      data-sheet=""
      className={cn(
        "relative z-20 rounded-t-[1.75rem] border-t border-border bg-background text-foreground sm:rounded-t-[2.5rem]",
        invert && "fx-invert",
        className,
      )}
    >
      {children}
    </div>
  );
}

// Un bloc de la feuille, aux marges de la page.
export function SheetBlock({ labelledBy, className, children }) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn("mx-auto flex w-full max-w-wide flex-col gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:gap-12 lg:px-10 lg:py-28", className)}
    >
      {children}
    </section>
  );
}

// Image d'un chapitre : un cadre qui s'ouvre jusqu'aux bords de l'écran.
export function StoryPicture({ media }) {
  return (
    <figure data-frame="" className="h-[170svh] motion-reduce:h-auto">
      <div data-frame-mask="" className="sticky top-0 h-svh overflow-hidden rounded-[inherit] motion-reduce:static motion-reduce:h-auto">
        <CmsImage media={media} sizes="100vw" className="size-full object-cover motion-reduce:h-auto motion-reduce:max-h-svh" />
      </div>
      {media.alt && <figcaption className="sr-only">{media.alt}</figcaption>}
    </figure>
  );
}
