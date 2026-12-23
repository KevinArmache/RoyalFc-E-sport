import { SiteShell } from "@/components/site/site-shell";

// Pages communes aux deux équipes, aux couleurs de la dernière section visitée (lib/theme.js).
export default function ClubLayout({ children }) {
  return <SiteShell>{children}</SiteShell>;
}
