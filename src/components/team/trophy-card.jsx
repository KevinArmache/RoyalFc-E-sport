import { Mark } from "@/components/site/logo";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { cn } from "@/lib/utils";

// Un titre du palmarès, en grande carte.
export function TrophyCard({ trophy, as: Heading = "h4", className }) {
  const { title, result, season, description, image, isExample } = trophy;

  return (
    <article
      {...exampleProps(trophy)}
      className={cn("grid overflow-hidden rounded-lg border border-border bg-card shadow-card md:grid-cols-2", className)}
    >
      <div className="relative min-h-52 overflow-hidden bg-surface-strong md:min-h-80">
        {image ? (
          <CmsImage media={image} sizes="(min-width: 768px) 50vw, 100vw" className="absolute inset-0 size-full object-cover" />
        ) : (
          <Mark name="crown" className="absolute inset-0 m-auto size-1/2 opacity-90" />
        )}
      </div>
      <div className="flex flex-col justify-between gap-8 p-6 sm:p-9">
        <div className="flex flex-wrap items-center gap-3">
          {season && <span className="text-sm font-bold tracking-[0.2em] text-primary-text uppercase">{season}</span>}
          <ExampleBadge show={isExample} />
        </div>
        <div>
          <Heading className="text-[clamp(1.75rem,4.5vw,3.75rem)] leading-[0.98] font-extrabold tracking-tighter text-balance">{title}</Heading>
          {result && <p className="mt-3 text-lg font-semibold sm:text-xl">{result}</p>}
          {description && <p className="mt-3 max-w-prose text-pretty whitespace-pre-line text-muted-foreground">{description}</p>}
        </div>
      </div>
    </article>
  );
}
