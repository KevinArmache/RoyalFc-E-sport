import { CROWN_MARK, ESPORT_MARK, FOOTBALL_MARK } from "@/components/site/marks";
import { cn } from "@/lib/utils";

const MARKS = { football: FOOTBALL_MARK, esport: ESPORT_MARK, crown: CROWN_MARK };

// Marque réduite, à la couleur du texte. name : football, esport ou crown (le club entier).
export function Mark({ name, className }) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <path fillRule="evenodd" d={MARKS[name]} />
    </svg>
  );
}
