import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { formatDate } from "@/lib/format";

// Postes ouverts : de grandes lignes qui se remplissent au survol et mènent au formulaire.
export function OfferList({ offers, team, timeZone, as: Heading = "h4", detailed = false }) {
  return (
    <ul className="border-t border-border">
      {offers.map((offer) => {
        const { id, title, game, role, description, requirements, closesAt, isExample } = offer;
        return (
          <li key={id} {...exampleProps(offer)} {...reveal} className="group relative isolate border-b border-border">
            <span aria-hidden="true" className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-primary transition-transform duration-500 ease-expo group-hover:scale-y-100 group-has-focus-visible:scale-y-100" />
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-7 transition-[padding,color] duration-500 ease-expo group-hover:px-4 group-hover:text-primary-foreground group-has-focus-visible:px-4 group-has-focus-visible:text-primary-foreground sm:py-9 sm:group-hover:px-8 sm:group-has-focus-visible:px-8">
              <div className="flex min-w-0 flex-col gap-2">
                <Heading className="text-[clamp(1.75rem,5.5vw,4rem)] leading-none font-extrabold tracking-tighter text-balance">
                  <Link href={`/${team}/join?offer=${encodeURIComponent(id)}#apply`} className="after:absolute after:inset-0 focus-visible:outline-hidden">
                    {title}
                  </Link>
                </Heading>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold opacity-75 sm:text-base">
                  {game && <span>{game.name}</span>}
                  {role && <span>{role}</span>}
                  {closesAt && (
                    <span>
                      Jusqu&apos;au <time dateTime={closesAt.toISOString()}>{formatDate(closesAt, timeZone)}</time>
                    </span>
                  )}
                  <ExampleBadge show={isExample} className="border-current text-current" />
                </p>
                {detailed && (description || requirements) && (
                  <div className="mt-2 grid max-w-4xl gap-4 text-pretty whitespace-pre-line sm:grid-cols-2 sm:gap-8">
                    {description && <p>{description}</p>}
                    {requirements && (
                      <div>
                        <p className="font-bold">Profil recherché</p>
                        <p>{requirements}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <ArrowUpRightIcon aria-hidden="true" strokeWidth={1.5} className="size-9 transition-transform duration-500 ease-expo group-hover:translate-x-1 group-hover:-translate-y-1 sm:size-14" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
