import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export function BackLink({ href, children }) {
  return (
    <Link
      href={href}
      className="group -mb-3 inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeftIcon aria-hidden="true" className="size-4 transition-transform group-hover:-translate-x-1" />
      {children}
    </Link>
  );
}
