import { useId } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Champ de formulaire : libellé, saisie, erreur et aide, reliés pour les lecteurs d'écran.
// L'enfant est une fonction qui reçoit les attributs à poser sur la saisie :
//   <Field label="Nom" error={errors?.name}>{(field) => <Input {...field} name="name" />}</Field>
function Field({ label, aside, error, hint, className, children }) {
  // Identifiant unique : Next garde les pages quittées dans le document, deux formulaires
  // peuvent donc y coexister.
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ");

  return (
    <div data-slot="field" className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined })}
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export { Field };
