import { clsx } from "clsx";
import { CrownMark } from "@/components/site/logo";

// Marque du club entier, pour les pages communes et le dashboard.
export function ClubBrand({ className }) {
  return (
    <span className={clsx("flex items-center gap-2.5 text-lg font-extrabold tracking-tight", className)}>
      <span className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground">
        <CrownMark />
      </span>
      Royal FC
    </span>
  );
}
