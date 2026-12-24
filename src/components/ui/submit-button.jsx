"use client";

import { useFormStatus } from "react-dom";
import { buttonVariants } from "@/components/ui/button-variants";
import { PendingDots } from "@/components/ui/pending-dots";
import { cn } from "@/lib/utils";

// Bouton d'envoi : bloqué et animé pendant que la Server Action du formulaire s'exécute. Sans le
// composant Button, dont l'option asChild alourdirait les pages à formulaire.
function SubmitButton({ children, pendingLabel = "Un instant...", variant, size, className, ...props }) {
  const { pending } = useFormStatus();

  return (
    <button
      data-slot="button"
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {pending ? (
        <>
          <PendingDots />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export { SubmitButton };
