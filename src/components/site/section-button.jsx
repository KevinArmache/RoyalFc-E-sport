import { ArrowRightIcon } from "lucide-react";
import { SmartLink } from "@/components/site/smart-link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Bouton d'une section. Rien tant que le texte ou la destination manque.
export function SectionButton({ label, href, className }) {
  if (!label || !href) return null;
  return (
    <Button asChild size="lg" data-magnetic="" className={cn("group rounded-full", className)}>
      <SmartLink href={href}>
        {label}
        <ArrowRightIcon aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1" />
      </SmartLink>
    </Button>
  );
}
