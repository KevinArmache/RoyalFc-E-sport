import { MailIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { SectionButton } from "@/components/site/section-button";
import { SheetBlock } from "@/components/story/sheet";
import { BlockHeader } from "@/components/team/block-header";
import { CmsImage } from "@/components/team/cms-image";
import { ExpandingGallery } from "@/components/team/expanding-gallery";
import { MatchRow } from "@/components/team/match-row";
import { NewsCard } from "@/components/team/news-card";
import { NextMatch } from "@/components/team/next-match";
import { OfferList } from "@/components/team/offer-list";
import { SponsorBand } from "@/components/team/sponsor-band";
import { StaffGrid } from "@/components/team/staff-grid";
import { TrophyStack } from "@/components/team/trophy-stack";
import { getSettings, getTimeZone } from "@/lib/content";
import { getOpenOffers, getSponsors } from "@/lib/team-content";
import { cn } from "@/lib/utils";

// Blocs communs aux deux équipes. Chacun ne renvoie rien tant qu'il n'a rien à montrer.

const RESULTS = 4;
const TROPHIES = 5;
const PICTURES = 6;

export const staffBlock = (staff) =>
  staff.length > 0 && (
    <SheetBlock key="staff" labelledBy="staff-title" className="pt-4 sm:pt-4 lg:pt-4">
      <BlockHeader id="staff-title" title="Le staff" />
      <StaffGrid staff={staff} />
    </SheetBlock>
  );

export const nextBlock = (match, team, timeZone) =>
  match && (
    <SheetBlock key="next">
      <NextMatch match={match} team={team} timeZone={timeZone} />
    </SheetBlock>
  );

export function Results({ results, team, timeZone, href }) {
  return (
    <section aria-labelledby="results-title" {...reveal} className="flex flex-col gap-6">
      <BlockHeader id="results-title" title="Résultats" href={href} linkLabel="Tous les matchs" />
      <ul className="border-t border-border">
        {results.slice(0, RESULTS).map((match) => (
          <MatchRow key={match.id} match={match} team={team} timeZone={timeZone} />
        ))}
      </ul>
    </section>
  );
}

export const trophiesBlock = (trophies, team) =>
  trophies.length > 0 && (
    <SheetBlock key="trophies" labelledBy="trophies-title">
      <BlockHeader
        id="trophies-title"
        title="Les trophées"
        count={trophies.length}
        href={`/${team}/honours`}
        linkLabel="Tout le palmarès"
      />
      <TrophyStack trophies={trophies.slice(0, TROPHIES)} />
    </SheetBlock>
  );

export function galleryBlock(gallery, team) {
  const pictures = gallery.filter(({ media }) => media.kind === "IMAGE").slice(0, PICTURES);
  return (
    pictures.length > 0 && (
      <SheetBlock key="gallery" labelledBy="gallery-title">
        <BlockHeader id="gallery-title" title="En images" href={`/${team}/gallery`} linkLabel="Toute la galerie" />
        <ExpandingGallery
          pictures={pictures.map(({ id, media, caption }) => ({
            id,
            caption,
            label: caption || media.alt || "Photo de l'équipe",
            image: (
              <CmsImage
                media={media}
                alt=""
                sizes="(min-width: 768px) 60vw, 100vw"
                className="absolute inset-0 size-full scale-110 object-cover grayscale transition duration-700 ease-expo group-aria-expanded:scale-100 group-aria-expanded:grayscale-0"
              />
            ),
          }))}
        />
      </SheetBlock>
    )
  );
}

export const newsBlock = (news, team, timeZone) =>
  news.length > 0 && (
    <SheetBlock key="news" labelledBy="news-title">
      <BlockHeader id="news-title" title="Actualités" href={`/${team}/news`} linkLabel="Toutes les actualités" />
      <div className={cn("grid gap-4 sm:gap-5", news.length > 1 && "lg:grid-cols-[1.5fr_1fr]")}>
        <div {...reveal}>
          <NewsCard article={news[0]} team={team} timeZone={timeZone} large />
        </div>
        {news.length > 1 && (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-1">
            {news.slice(1, 3).map((article) => (
              <div key={article.id} {...reveal}>
                <NewsCard article={article} team={team} timeZone={timeZone} />
              </div>
            ))}
          </div>
        )}
      </div>
    </SheetBlock>
  );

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
  ];
}
