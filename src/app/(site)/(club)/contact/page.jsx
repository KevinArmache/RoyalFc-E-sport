import { Suspense } from "react";
import { ClubPage } from "@/components/site/club-page";
import { Mark } from "@/components/site/logo";
import { ContactForm } from "@/components/site/public-form";
import { SmartLink } from "@/components/site/smart-link";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { SOCIAL_OPTIONS } from "@/cms/collections";
import { getSettings } from "@/lib/content";
import { cmsMetadata } from "@/lib/seo";
import { TEAMS } from "@/lib/teams";

export const generateMetadata = () => cmsMetadata("contact");

const linkClassName =
  "inline-flex min-h-11 items-center underline decoration-border decoration-2 underline-offset-8 transition-colors hover:decoration-primary";

export default async function ContactPage({ searchParams }) {
  const { contactEmail, phone, address, socials } = await getSettings();
  const details = [
    contactEmail && ["E-mail", <a key="email" href={`mailto:${contactEmail}`} className={linkClassName}>{contactEmail}</a>],
    phone && ["Téléphone", <a key="phone" href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={linkClassName}>{phone}</a>],
    address && ["Adresse", <address key="address" className="whitespace-pre-line not-italic">{address}</address>],
    socials.length > 0 && ["Réseaux", (
      <ul key="socials" className="flex flex-wrap gap-x-6">
        {socials.map(({ platform, url }) => (
          <li key={url}>
            <SmartLink href={url} newTab className={linkClassName}>{SOCIAL_OPTIONS.find(({ value }) => value === platform)?.label}</SmartLink>
          </li>
        ))}
      </ul>
    )],
  ].filter(Boolean);

  return (
    <ClubPage page="contact">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        {details.length === 0 ? (
          <Mark name="crown" className="hidden size-full max-w-md self-start opacity-10 lg:block" />
        ) : (
          <dl className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            {details.map(([label, value]) => (
              <div key={label} className="border-t border-border pt-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-lg font-semibold tracking-tight break-words sm:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <Suspense fallback={<FormSkeleton fields={5} />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </ClubPage>
  );
}

// L'équipe d'où vient le visiteur arrive par l'adresse : ?team=football
async function Form({ searchParams }) {
  const { team } = await searchParams;
  const chosen = typeof team === "string" && Object.hasOwn(TEAMS, team) ? team.toUpperCase() : "";
  return <ContactForm key={chosen} team={chosen} />;
}
