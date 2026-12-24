"use client";

import { useEffect } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";

// Contenu des pages d'erreur (error.jsx). La référence permet de retrouver l'erreur dans les
// journaux du serveur. Next charge ces pages avec toutes les autres : elles reprennent l'allure des
// cartes, des boutons et des icônes sans importer leurs composants.
export function ErrorState({ error, retry, homeHref = "/", homeLabel = "Retour à l'accueil" }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Erreur du serveur : elle porte une référence, un nouveau rendu suffit souvent. Erreur
  // survenue dans le navigateur : retry() la referait, il faut recharger la page.
  function tryAgain() {
    if (error?.digest) retry();
    else window.location.reload();
  }

  return (
    <div
      data-spotlight=""
      suppressHydrationWarning
      className="flex w-full max-w-lg animate-rise-in flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center text-card-foreground shadow-card sm:p-10"
    >
      <span
        aria-hidden="true"
        className="mb-1 grid size-14 place-items-center rounded-lg bg-destructive/10 text-destructive"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-7">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01" />
        </svg>
      </span>
      <h1 className="text-2xl font-extrabold tracking-tight">Un problème est survenu</h1>
      <p className="max-w-md text-pretty text-muted-foreground">
        La page n&apos;a pas pu se charger. Vérifiez votre connexion puis réessayez.
      </p>
      {error?.digest && (
        <p className="font-mono text-xs text-muted-foreground">Référence&nbsp;: {error.digest}</p>
      )}
      <div className="mt-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <button type="button" onClick={tryAgain} className={buttonVariants()}>Réessayer</button>
        <Link href={homeHref} className={buttonVariants({ variant: "outline" })}>{homeLabel}</Link>
      </div>
    </div>
  );
}
