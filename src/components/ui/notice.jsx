import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  info: { icon: InfoIcon, role: "status", className: "border border-border bg-background/60 text-foreground" },
  success: { icon: CircleCheckIcon, role: "status", className: "animate-rise-in bg-success/10 text-success" },
  error: { icon: CircleAlertIcon, role: "alert", className: "animate-shake bg-destructive/10 text-destructive" },
};

// Message d'un formulaire ou d'une page : information, réussite ou erreur.
function Notice({ tone = "info", className, children }) {
  const { icon: Icon, role, className: toneClassName } = TONES[tone];

  return (
    <div
      role={role}
      className={cn("flex items-start gap-2.5 rounded-md px-4 py-3 text-sm font-medium", toneClassName, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export { Notice };
