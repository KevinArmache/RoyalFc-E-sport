import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Titre d'un bloc de contenu, avec le lien vers la page complète.
export function BlockHeader({ id, title, count, href, linkLabel, className }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <h3 id={id} className="text-[clamp(2rem,6.5vw,4.5rem)] leading-[0.95] font-extrabold tracking-tighter text-balance">
        {title}
        {count > 0 && (
          <sup className="ml-2 align-super text-[max(0.28em,0.8125rem)] font-bold tracking-normal text-muted-foreground">
            <span className="sr-only">, </span>
            {count}
          </sup>
        )}
      </h3>
      {href && (
        <Link
          href={href}
          className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold underline decoration-border decoration-2 underline-offset-8 transition-colors hover:decoration-primary sm:text-base"
        >
          {linkLabel}
          <ArrowRightIcon aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
