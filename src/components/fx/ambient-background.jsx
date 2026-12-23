import { cn } from "@/lib/utils";

// Fond vivant : halo à la couleur de la section, et trame de points en version pleine.
// Uniquement des transform et opacity pour rester fluide sur mobile. Le bas s'efface en douceur, sans
// trait là où le bloc s'arrête. Le parent doit être `relative isolate`.
export function AmbientBackground({ variant = "full", className }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden mask-b-from-35%", className)}
    >
      {variant === "full" && <div className="fx-dots absolute inset-0" />}
      <div
        className="absolute -top-[35vh] left-1/2 size-[min(140vw,900px)] animate-aurora-3 rounded-full opacity-40 dark:opacity-25"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--primary) 50%, transparent) 0%, transparent 62%)",
        }}
      />
    </div>
  );
}
