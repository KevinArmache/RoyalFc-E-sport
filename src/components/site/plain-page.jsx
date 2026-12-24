import Link from "next/link";
import { AmbientBackground } from "@/components/fx/ambient-background";
import { ClubBrand } from "@/components/site/club-brand";

// Page hors section (connexion, erreur, page introuvable) : marque du club en haut, contenu
// centré. action : bouton affiché à droite de l'en-tête.
export function PlainPage({ action, variant, children }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-background">
      <AmbientBackground variant={variant} />
      <header
        className="flex items-center justify-between px-5 pb-4 sm:px-8"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top, 0px))" }}
      >
        <Link href="/" aria-label="Royal FC, retour au site" className="flex min-h-11 items-center">
          <ClubBrand />
        </Link>
        {action}
      </header>
      <main id="content" className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
        {children}
      </main>
    </div>
  );
}
