import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

// Cadre des pages : en-tête, contenu et pied de page. Sans équipe, c'est celui des pages communes.
export function SiteShell({ team, children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div aria-hidden="true" className="fx-scroll-progress" />
      <SiteHeader team={team} />
      <main id="content" className="flex-1">
        {children}
      </main>
      <SiteFooter team={team} />
    </div>
  );
}
