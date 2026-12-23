import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

// Suite de la visite, en bas d'une sous-page. pages : [{ href, label }].
export function NextPages({ pages }) {
  return (
    <nav aria-label="Continuer la visite" className="border-t border-border">
      <ul>
        {pages.map(({ href, label }) => (
          <li key={href} className="border-b border-border">
            <Link href={href} className="group flex items-center justify-between gap-6 py-6 text-[clamp(1.75rem,6vw,4.5rem)] leading-none font-extrabold tracking-tighter sm:py-8">
              <span className="transition-transform duration-500 ease-expo group-hover:translate-x-3">{label}</span>
              <ArrowRightIcon aria-hidden="true" strokeWidth={1.5} className="size-9 shrink-0 transition-transform duration-500 ease-expo group-hover:translate-x-2 sm:size-14" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
