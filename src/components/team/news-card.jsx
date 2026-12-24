import Link from "next/link";
import { Mark } from "@/components/site/logo";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// Une actualité dans une liste. large : à la une. Seule sur une rangée large, la photo passe à gauche.
export function NewsCard({ article, team, timeZone, large = false, as: Heading = "h4", className }) {
  const { slug, title, excerpt, cover, displayDate, isExample } = article;

  return (
    <article
      {...exampleProps(article)}
      data-spotlight=""
      suppressHydrationWarning
      className={cn("group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card", !large && "@2xl:flex-row", className)}
    >
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-surface-strong", large ? "lg:aspect-auto lg:min-h-80 lg:flex-1" : "@2xl:aspect-auto @2xl:min-h-80 @2xl:w-1/2 @2xl:shrink-0")}>
        {cover ? (
          <CmsImage
            media={cover}
            sizes={large ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 640px) 50vw, 100vw"}
            // Football : la couleur vient au survol. Au doigt et en e-sport, dès l'arrivée à l'écran.
            className={cn(
              "absolute inset-0 size-full object-cover grayscale transition duration-700 ease-expo group-hover:scale-105 group-hover:grayscale-0",
              team === "esport" ? "in-data-revealed:grayscale-0" : "pointer-coarse:in-data-revealed:grayscale-0",
            )}
          />
        ) : (
          <Mark name={team} className="absolute inset-0 m-auto size-2/5 opacity-15 transition-transform duration-700 ease-expo group-hover:scale-110" />
        )}
      </div>
      <div className={cn("flex flex-col gap-2 p-5 sm:p-6", !large && "@2xl:flex-1 @2xl:justify-center @2xl:gap-4 @2xl:p-10")}>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <time dateTime={displayDate.toISOString()}>{formatDate(displayDate, timeZone)}</time>
          <ExampleBadge show={isExample} />
        </div>
        <Heading className={cn("font-extrabold tracking-tight text-balance", large ? "text-2xl sm:text-4xl" : "text-xl @2xl:text-3xl", "leading-tight")}>
          {/* Toute la carte est cliquable, le lien garde le titre pour nom. */}
          <Link href={`/${team}/news/${slug}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-hidden focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-primary">
            {title}
          </Link>
        </Heading>
        {excerpt && <p className="line-clamp-3 text-pretty text-muted-foreground">{excerpt}</p>}
      </div>
    </article>
  );
}
