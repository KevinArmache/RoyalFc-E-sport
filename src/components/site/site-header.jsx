import Link from "next/link";
import { ClubBrand } from "@/components/site/club-brand";
import { HeaderMotion } from "@/components/site/header-motion";
import { Mark } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SmartLink } from "@/components/site/smart-link";
import { getMenu } from "@/lib/content";
import { otherTeam, TEAMS } from "@/lib/teams";

// En-tête : transparent en haut de page, il se floute et prend une bordure dès que l'on défile
// (animation liée au défilement). Sans équipe, il mène aux deux sections.
export async function SiteHeader({ team }) {
  const items = team ? await getMenu(team) : [];
  const teams = team ? [otherTeam(team)] : Object.values(TEAMS);

  return (
    <header
      className="fx-header-scroll sticky top-0 z-50 border-b border-transparent text-foreground transition-[translate] duration-500 ease-expo not-motion-reduce:not-has-focus-visible:data-hidden:-translate-y-full"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <HeaderMotion />
      <div className="mx-auto flex w-full max-w-wide items-center justify-between gap-3 px-5 py-3 sm:px-8 lg:px-10">
        {team ? <TeamBrand team={TEAMS[team]} /> : (
          <Link href="/" aria-label="Royal FC, choisir une équipe" className="flex min-h-11 items-center">
            <ClubBrand className="max-sm:text-[0px]" />
          </Link>
        )}

        {items.length > 0 && (
          <nav aria-label="Menu principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {items.map((item) => (
                <li key={item.id}>
                  <SmartLink
                    href={item.href}
                    newTab={item.newTab}
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
                  >
                    {item.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-2">
          <nav aria-label={team ? "Changer d'équipe" : "Choisir une équipe"} className="flex items-center gap-2">
            {/* Aux couleurs de l'équipe : un aperçu de ce qui attend derrière. */}
            {teams.map(({ id, href, label }) => (
              <Link
                key={id}
                href={href}
                data-section={id}
                data-theme={id === "esport" ? "dark" : "light"}
                data-magnetic=""
                className="group inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-background pr-3 pl-2 text-sm font-semibold whitespace-nowrap text-foreground hover:shadow-glow active:scale-95 max-[22.5rem]:pl-3 sm:gap-2 sm:pr-4 sm:pl-3"
              >
                <Mark
                  name={id}
                  className="size-6 text-primary-text transition-transform duration-500 ease-spring group-hover:rotate-12 max-[22.5rem]:hidden"
                />
                {label}
              </Link>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </div>

      {/* Téléphone et tablette : une ligne qui défile au doigt, sans menu à ouvrir. */}
      {items.length > 0 && (
        <nav aria-label="Menu principal" className="lg:hidden">
          <ul className="flex gap-1 overflow-x-auto px-3 pb-1.5 [scrollbar-width:none] sm:px-6">
            {items.map((item) => (
              <li key={item.id} className="shrink-0">
                <SmartLink
                  href={item.href}
                  newTab={item.newTab}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

function TeamBrand({ team: { id, href, label } }) {
  return (
    <Link
      href={href}
      className="group flex min-h-11 items-center gap-2.5 text-lg font-extrabold tracking-tight"
    >
      <Mark
        name={id}
        className="size-9 text-primary-text transition-transform duration-500 ease-spring group-hover:scale-110 group-hover:-rotate-6"
      />
      <span>
        Royal FC{" "}
        <span className="block text-xs leading-none font-semibold tracking-normal text-muted-foreground">{label}</span>
        <span className="sr-only">, accueil de la section</span>
      </span>
    </Link>
  );
}
