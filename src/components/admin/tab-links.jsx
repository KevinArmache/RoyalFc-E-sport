import Link from "next/link";
import { cn } from "@/lib/utils";

// Onglets qui changent d'adresse. items : [{ id, href, label, badge }], current : id de l'onglet
// actif, son adresse par défaut. variant « text » : second niveau, sans contour.
export function TabLinks({ label, items, current, variant = "pill" }) {
  return (
    <nav aria-label={label}>
      <ul className={cn("flex flex-wrap", variant === "pill" ? "gap-2" : "gap-x-5")}>
        {items.map(({ id, href, label: text, badge }) => {
          const active = (id ?? href) === current;
          return (
            <li key={id ?? href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors active:scale-95",
                  variant === "pill"
                    ? ["rounded-full border px-4", active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-surface hover:text-foreground"]
                    : ["border-b-2", active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"],
                )}
              >
                {text}
                {badge && <span aria-label="modifications à publier" className="size-2 rounded-full bg-current" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
