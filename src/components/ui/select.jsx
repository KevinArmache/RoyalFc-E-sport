import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Liste de choix native : sur téléphone, elle ouvre le sélecteur du système.
function Select({ className, children, ...props }) {
  return (
    <div className="relative min-w-0">
      <select
        data-slot="select"
        className={cn(
          "h-11 w-full min-w-0 appearance-none truncate rounded-md border border-input bg-background pr-10 pl-3.5 text-base",
          "transition-[border-color,box-shadow] duration-300 hover:border-primary/50",
          "focus:border-primary focus:shadow-glow focus:outline-2 focus:outline-offset-1 focus:outline-primary",
          "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

export { Select };
