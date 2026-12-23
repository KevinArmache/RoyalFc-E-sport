import { cn } from "@/lib/utils";

// Le contenu et le pied de carte n'enlèvent leur marge haute que lorsqu'ils suivent
// directement un en-tête ou un contenu. Utilisés seuls, ils gardent une marge complète.
const stackedSpacing = "[[data-slot=card-header]+&]:pt-0 [[data-slot=card-content]+&]:pt-0";

// Halo sous le doigt ou la souris par défaut (spotlight={false} pour le couper).
function Card({ as: Element = "div", className, spotlight = true, ...props }) {
  return (
    <Element
      data-slot="card"
      data-spotlight={spotlight ? "" : undefined}
      suppressHydrationWarning={spotlight}
      className={cn("rounded-lg border border-border bg-card text-card-foreground shadow-card", className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }) {
  return (
    <div data-slot="card-header" className={cn("flex flex-col gap-1.5 p-5 sm:p-6", className)} {...props} />
  );
}

// as : niveau du titre, h2 par défaut ; h1 quand la carte porte le titre de la page.
function CardTitle({ as: Heading = "h2", className, ...props }) {
  return (
    <Heading
      data-slot="card-title"
      className={cn("text-lg font-bold tracking-tight text-balance sm:text-xl", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn("p-5 sm:p-6", stackedSpacing, className)} {...props} />;
}

function CardFooter({ className, ...props }) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center gap-3 p-5 sm:p-6", stackedSpacing, className)}
      {...props}
    />
  );
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
