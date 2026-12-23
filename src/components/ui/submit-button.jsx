"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { PendingDots } from "@/components/ui/pending-dots";

// Bouton d'envoi : bloqué et animé pendant que la Server Action du formulaire s'exécute.
function SubmitButton({ children, pendingLabel = "Un instant...", ...props }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <PendingDots />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export { SubmitButton };
