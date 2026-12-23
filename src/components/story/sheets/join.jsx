import { MailIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { SectionButton } from "@/components/site/section-button";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { OfferList } from "@/components/team/offer-list";
import { SponsorBand } from "@/components/team/sponsor-band";
import { getSettings, getTimeZone } from "@/lib/content";
import { getOpenOffers, getSponsors } from "@/lib/team-content";

// Les offres, les sponsors et le contact, après le chapitre Rejoindre.
export async function joinBlocks(team) {
  const id = team.toUpperCase();
  const [offers, sponsors, { contactEmail }, timeZone] = await Promise.all([
    getOpenOffers(id), getSponsors(id), getSettings(), getTimeZone(),
  ]);

  return [
    offers.length > 0 && (
      <SheetBlock key="offers" labelledBy="offers-title">
        <BlockHeader id="offers-title" title="Postes ouverts" count={offers.length} href={`/${team}/join`} linkLabel="Candidature spontanée" />
        <OfferList offers={offers} team={team} timeZone={timeZone} />
      </SheetBlock>
    ),
    sponsors.length > 0 && (
      <section key="sponsors" aria-labelledby="sponsors-title" className="flex flex-col gap-10 py-16 sm:py-20 lg:gap-14 lg:py-28">
        <BlockHeader
          id="sponsors-title"
          title="Ils jouent avec nous"
          href="/sponsors"
          linkLabel="Tous les sponsors"
          className="mx-auto w-full max-w-wide px-5 sm:px-8 lg:px-10"
        />
        <SponsorBand sponsors={sponsors} />
      </section>
    ),
    <SheetBlock key="contact" labelledBy="contact-title" className="items-start border-t border-border">
      <h3 id="contact-title" {...reveal} className="text-[clamp(2.5rem,11vw,10rem)] leading-[0.9] font-extrabold tracking-tighter text-balance">
        On se parle ?
      </h3>
      <div {...reveal} className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <SectionButton label="Nous écrire" href={`/contact?team=${team}`} />
        {contactEmail && (
          <a href={`mailto:${contactEmail}`} className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-border decoration-2 underline-offset-8 transition-colors hover:decoration-primary">
            <MailIcon aria-hidden="true" className="size-4" />
            {contactEmail}
          </a>
        )}
      </div>
    </SheetBlock>,
  ].filter(Boolean);
}
