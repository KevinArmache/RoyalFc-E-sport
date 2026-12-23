"use client";

import { useTransition } from "react";
import { notify } from "@/components/admin/notify";
import { Button } from "@/components/ui/button";
import { PendingDots } from "@/components/ui/pending-dots";

// Bouton qui exécute une Server Action sans formulaire et annonce son résultat.
export function ActionButton({ action, children, ...props }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        startTransition(async () => {
          notify(await action());
        })
      }
      {...props}
    >
      {pending && <PendingDots />}
      {children}
    </Button>
  );
}
