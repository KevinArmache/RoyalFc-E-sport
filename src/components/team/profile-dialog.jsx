"use client";

import { useEffect, useRef } from "react";

// Fenêtre d'une fiche et bouton invisible qui l'ouvre, posé sur toute la carte. label : nom du bouton.
// Elle se ferme avec Échap, en touchant autour, ou par un bouton placé dans un <form method="dialog">.
export function ProfileDialog({ label, children, ...props }) {
  const dialogRef = useRef(null);

  // Next garde la page quittée en mémoire : elle doit se rouvrir sans sa fenêtre.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog.close();
  }, []);

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={label} onClick={() => dialogRef.current.showModal()} className="absolute inset-0 rounded-lg" />
      <dialog ref={dialogRef} onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()} {...props}>
        {children}
      </dialog>
    </>
  );
}
