import { ArrowUpRightIcon } from "lucide-react";
import { ClubPage } from "@/components/site/club-page";
import { SectionButton } from "@/components/site/section-button";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { SponsorMark } from "@/components/team/sponsor-mark";
import { isWebUrl } from "@/cms/links";
import { reveal } from "@/components/fx/reveal";
import { cmsMetadata } from "@/lib/seo";
import { getSponsors } from "@/lib/team-content";
import { cn } from "@/lib/utils";

export const generateMetadata = () => cmsMetadata("sponsors");

// Du plus engagé au plus discret : les cartes rapetissent avec le niveau. Une rangée est toujours
// pleine, même avec un seul sponsor.
const TIERS = [
  { id: "MAIN", one: "Sponsor principal", many: "Sponsors principaux", grid: "grid-cols-[repeat(auto-fit,minmax(min(100%,32rem),1fr))]", tile: "min-h-64 sm:min-h-80", logo: "h-24 max-w-[80%] sm:h-36 sm:max-w-[80%]" },
  { id: "OFFICIAL", one: "Sponsor officiel", many: "Sponsors officiels", grid: "grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))]", tile: "min-h-52 sm:min-h-60", logo: "h-16 max-w-[80%] sm:h-24 sm:max-w-[80%]" },
  { id: "PARTNER", one: "Partenaire", many: "Partenaires", grid: "grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]", tile: "min-h-40 sm:min-h-44", logo: "h-12 max-w-[80%] text-2xl sm:h-16 sm:max-w-[80%] sm:text-3xl" },
];

export default async function SponsorsPage() {
  const sponsors = await getSponsors();
  const groups = TIERS.map((tier) => ({ ...tier, members: sponsors.filter((sponsor) => sponsor.tier === tier.id) }));

  return (
    <ClubPage page="sponsors">
      {groups.filter(({ members }) => members.length > 0).map(({ id, one, many, grid, tile, logo, members }) => (
        <section key={id} aria-labelledby={`tier-${id}`} className="flex flex-col gap-6">
          <h2 id={`tier-${id}`} className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{members.length > 1 ? many : one}</h2>
          <ul className={cn("grid gap-3 sm:gap-4", grid)}>
            {members.map((sponsor) => (
              <li key={sponsor.id} {...exampleProps(sponsor)} {...reveal}>
                <SponsorTile sponsor={sponsor} className={tile} logoClassName={logo} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="partner-title" {...reveal} className="flex flex-col items-start gap-6 border-t border-border pt-10 lg:pt-16">
        <h2 id="partner-title" className="text-[clamp(2.25rem,8vw,7.5rem)] leading-[0.92] font-extrabold tracking-tighter text-balance">Devenir sponsor</h2>
        <p className="max-w-xl text-pretty text-muted-foreground sm:text-lg">
          Vous voulez soutenir une équipe, ou les deux ? Écrivez-nous. Nous vous présenterons le club et ce que nous pouvons faire ensemble.
        </p>
        <SectionButton label="Nous écrire" href="/contact" />
      </section>
    </ClubPage>
  );
}

function SponsorTile({ sponsor, className, logoClassName }) {
  const { url, isExample } = sponsor;
  const linked = isWebUrl(url ?? "");
  const Tile = linked ? "a" : "div";

  return (
    <Tile
      {...(linked && { href: url, target: "_blank", rel: "noopener noreferrer sponsored" })}
      data-spotlight=""
      suppressHydrationWarning
      className={cn("group grid h-full place-items-center overflow-hidden rounded-lg border border-border bg-card p-6 text-center", className)}
    >
      <SponsorMark sponsor={sponsor} sizes="480px" className={cn("whitespace-normal grayscale transition duration-500 ease-expo group-hover:scale-105 group-hover:grayscale-0", logoClassName)} />
      <ExampleBadge show={isExample} className="absolute top-3 left-3" />
      {linked && <ArrowUpRightIcon aria-hidden="true" className="absolute top-3 right-3 size-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
    </Tile>
  );
}
