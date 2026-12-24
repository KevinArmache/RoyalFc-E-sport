import { Mark } from "@/components/site/logo";
import { Signature } from "@/components/site/signature";
import { SmartLink } from "@/components/site/smart-link";
import { SOCIAL_OPTIONS } from "@/cms/collections";
import { getMenu, getSettings } from "@/lib/content";
import { TEAMS } from "@/lib/teams";

const linkClassName =
  "relative inline-flex min-h-11 items-center text-muted-foreground transition-colors after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:text-foreground hover:after:scale-x-100";

// content-visibility : hors de l'écran, ses animations sont en pause et ne coûtent rien.
export async function SiteFooter({ team }) {
  const [links, { name, socials, contactEmail, phone, address }] = await Promise.all([getMenu("footer"), getSettings()]);

  return (
    <footer className="relative z-20 overflow-hidden border-t border-border bg-background [contain-intrinsic-size:auto_28rem] [content-visibility:auto]">
      <div className="mx-auto flex w-full max-w-wide flex-col gap-6 px-5 pt-10 pb-6 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <p className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight whitespace-nowrap">
            <Mark name={team ?? "crown"} className="size-8 text-primary-text" />
            {team ? TEAMS[team].name : name}
          </p>
          <nav aria-label="Liens du pied de page">
            <ul className="flex flex-wrap gap-x-6 text-sm font-semibold">
              {links.map((link) => (
                <li key={link.id}>
                  <SmartLink href={link.href} newTab={link.newTab} className={linkClassName}>
                    {link.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {(contactEmail || phone || address || socials.length > 0) && (
          <div className="flex flex-col gap-x-8 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center">
            {contactEmail && <a href={`mailto:${contactEmail}`} className={linkClassName}>{contactEmail}</a>}
            {phone && <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={linkClassName}>{phone}</a>}
            {address && <address className="py-2 whitespace-pre-line not-italic">{address}</address>}
            {socials.length > 0 && (
              <ul aria-label="Réseaux sociaux" className="flex flex-wrap gap-x-6 sm:ml-auto">
                {socials.map(({ platform, url }) => (
                  <li key={url}>
                    <SmartLink href={url} newTab className={linkClassName}>
                      {SOCIAL_OPTIONS.find(({ value }) => value === platform)?.label}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="border-t border-border pt-5">
          <Signature />
        </div>
      </div>

      <p
        aria-hidden="true"
        className="fx-wordmark -mb-[0.16em] text-center text-[21vw] leading-none font-extrabold tracking-tighter whitespace-nowrap select-none"
      >
        Royal FC
      </p>
    </footer>
  );
}
