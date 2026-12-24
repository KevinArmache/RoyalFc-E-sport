import { cn } from "@/lib/utils";

// Grille de cartes sans trou, quel que soit leur nombre : deux colonnes sur tablette, trois au-delà,
// et une dernière rangée qui s'élargit. lead : la première carte est à la une, sur deux colonnes et
// deux rangées.
const threeColumns = (count, lead) => lead || count > 2;

export const gridColumns = (count, lead = false) => cn("sm:grid-cols-2", threeColumns(count, lead) && "lg:grid-cols-3");

export function gridSpan(index, count, lead = false) {
  if (lead && index === 0) return cn("sm:col-span-2", count === 1 && "lg:col-span-3", count > 2 && "lg:row-span-2");
  const last = index === count - 1;
  const ordinary = lead ? count - 1 : count;
  const extra = (lead ? Math.max(count - 3, 0) : count) % 3;
  return cn(
    last && ordinary % 2 === 1 && "sm:col-span-2",
    threeColumns(count, lead) && (extra === 1 && last ? "lg:col-span-3" : extra === 2 && index === count - 2 ? "lg:col-span-2" : "lg:col-span-1"),
  );
}
