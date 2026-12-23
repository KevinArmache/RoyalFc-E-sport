import { Mark } from "@/components/site/logo";
import { cn } from "@/lib/utils";

// Marque du club entier, pour les pages communes et le dashboard.
export function ClubBrand({ className }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-lg font-extrabold tracking-tight", className)}>
      <span className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground">
        <Mark name="crown" className="size-8" />
      </span>
      Royal FC
    </span>
  );
}
