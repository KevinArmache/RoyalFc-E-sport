import { Mark } from "@/components/site/logo";
import { CmsImage } from "@/components/team/cms-image";
import { cn } from "@/lib/utils";

const letters = (name) => name.split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0]).join("").toUpperCase();

// Écusson d'une équipe : la marque du club, le logo de l'adversaire, ou ses initiales.
export function Crest({ team, logo, name, sizes = "96px", className }) {
  if (team) return <Mark name={team} className={cn("text-primary-text", className)} />;
  if (logo) return <CmsImage media={logo} alt="" sizes={sizes} className={cn("object-contain", className)} />;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d="M32 4L56 12V32C56 46 45 56 32 60C19 56 8 46 8 32V12Z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <text x="32" y="40" textAnchor="middle" fill="currentColor" fontSize="20" fontWeight="800" style={{ fontFamily: "var(--font-geist-sans)" }}>
        {letters(name)}
      </text>
    </svg>
  );
}
