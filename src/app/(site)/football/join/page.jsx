import { Suspense } from "react";
import { ApplicationForm } from "@/components/site/public-form";
import { NextPages } from "@/components/team/next-pages";
import { OfferList } from "@/components/team/offer-list";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getTimeZone } from "@/lib/content";
import { cmsMetadata } from "@/lib/seo";
import { getOpenOffers } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-join");

export default async function JoinPage({ searchParams }) {
  const [offers, timeZone] = await Promise.all([getOpenOffers("FOOTBALL"), getTimeZone()]);

  return (
    <TeamPage team="football" page="football-join">
      {offers.length > 0 && (
        <PagePart id="offers" title="Postes ouverts" count={offers.length}>
          <OfferList offers={offers} team="football" timeZone={timeZone} as="h3" detailed />
        </PagePart>
      )}
      <section id="apply" aria-labelledby="apply-title" className="grid scroll-mt-16 gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <h2 id="apply-title" className="text-[clamp(2rem,6vw,5rem)] leading-[0.94] font-extrabold tracking-tighter text-balance">Votre candidature</h2>
          <p className="max-w-md text-pretty text-muted-foreground">
            {offers.length > 0
              ? "Choisissez un poste ouvert, ou laissez «\u00a0Candidature spontanée\u00a0» : nous la lirons aussi."
              : "Aucun poste n'est ouvert en ce moment, mais vous pouvez vous présenter à l'équipe."}
          </p>
        </div>
        <Suspense fallback={<FormSkeleton fields={7} />}>
          <Application offers={offers.map(({ id, title }) => ({ id, title }))} searchParams={searchParams} />
        </Suspense>
      </section>
      <NextPages pages={[{ href: "/football/squad", label: "L'effectif" }, { href: "/contact?team=football", label: "Nous écrire" }]} />
    </TeamPage>
  );
}

// Le formulaire dépend de l'adresse demandée. L'attendre ici le fait arriver complet du serveur,
// sans laisser le navigateur le construire.
async function Application({ offers, searchParams }) {
  await searchParams;
  return <ApplicationForm team="FOOTBALL" offers={offers} />;
}
