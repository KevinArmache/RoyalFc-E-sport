"use client";

import { useState, useTransition } from "react";
import { notify } from "@/components/admin/notify";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { PendingDots } from "@/components/ui/pending-dots";

// Bouton qui demande confirmation avant d'exécuter une Server Action, puis annonce son résultat.
export function ConfirmButton({ action, title, description, confirmLabel, confirmVariant = "destructive", children, ...props }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm(event) {
    // La fenêtre reste ouverte jusqu'à la fin de l'action.
    event.preventDefault();
    startTransition(async () => {
      notify(await action());
      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button {...props}>{children}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Annuler</AlertDialogCancel>
          <AlertDialogAction variant={confirmVariant} disabled={pending} aria-busy={pending} onClick={confirm}>
            {pending && <PendingDots />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
