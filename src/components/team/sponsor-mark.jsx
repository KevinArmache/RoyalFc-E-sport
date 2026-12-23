import { CmsImage } from "@/components/team/cms-image";
import { cn } from "@/lib/utils";

// Logo d'un sponsor, ou son nom en grand sans logo.
export function SponsorMark({ sponsor: { name, logo }, className, sizes = "240px" }) {
  if (!logo) return <span className={cn("text-3xl font-extrabold tracking-tighter whitespace-nowrap sm:text-5xl", className)}>{name}</span>;
  return <CmsImage media={logo} alt={name} sizes={sizes} className={cn("h-12 w-auto max-w-56 object-contain sm:h-18", className)} />;
}
