import Link from "next/link";
import { AmbientBackground } from "@/components/fx/ambient-background";
import { SplitWords } from "@/components/fx/split-words";
import { cn } from "@/lib/utils";

// Haut d'une sous-page : titre géant, phrase d'introduction et chemin de retour. trail : pages
// parentes, [{ href, label }]. scene : place réservée au ballon 3D (data-chapter), type est sa pose.
export function PageIntro({ title, text, trail = [], scene, type, className }) {
  return (
    <section
      data-chapter={scene ? type : undefined}
      className={cn("relative -mt-header overflow-clip", scene ? "min-h-[min(86svh,52rem)]" : "isolate", className)}
    >
      {!scene && <AmbientBackground />}
      <div
        className={cn(
          "mx-auto grid w-full max-w-wide px-5 pt-[calc(var(--header-height)+1rem)] pb-12 sm:px-8 lg:px-10",
          scene
            ? "min-h-[inherit] grid-rows-[minmax(11rem,1fr)_auto] gap-4 wide:grid-cols-[1.5fr_1fr] wide:grid-rows-1 wide:items-center"
            : "gap-6 lg:pt-[calc(var(--header-height)+5rem)] lg:pb-20",
        )}
      >
        {/* Écrit avant la scène, chacun dans sa case : rien ne bouge si la page s'affiche en deux fois. */}
        <div
          data-lift={scene ? "" : undefined}
          className={cn("relative z-20 flex flex-col items-start gap-5 lg:gap-7", scene && "row-start-2 wide:row-start-1")}
        >
          {trail.length > 0 && (
            <nav aria-label="Fil d'Ariane">
              <ol className="flex flex-wrap items-center text-sm font-semibold text-muted-foreground">
                {trail.map(({ href, label }) => (
                  <li key={href} className="flex items-center after:mx-2.5 after:content-['/'] last:after:hidden">
                    <Link href={href} className="inline-flex min-h-11 items-center transition-colors hover:text-foreground">
                      {label}
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <h1
            className={cn(
              "font-extrabold tracking-tighter text-balance",
              title.length > 24
                ? "text-[clamp(2.5rem,min(9.5vw,17svh),8rem)] leading-[0.94]"
                : "text-[clamp(3.25rem,min(13vw,24svh),12.5rem)] leading-[0.88]",
            )}
          >
            <SplitWords text={title} />
          </h1>
          {text && (
            <p className="max-w-xl animate-rise-in text-base text-pretty whitespace-pre-line text-muted-foreground [animation-delay:300ms] sm:text-lg">
              {text}
            </p>
          )}
        </div>
        {scene}
      </div>
    </section>
  );
}
