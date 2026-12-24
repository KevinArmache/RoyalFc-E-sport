"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// Contenu des pages d'erreur (error.jsx). La référence permet de retrouver l'erreur dans les
// journaux du serveur.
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
    <Card className="w-full max-w-lg animate-rise-in">
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center sm:p-10">
        <span
          aria-hidden="true"
          className="mb-1 grid size-14 place-items-center rounded-lg bg-destructive/10 text-destructive"
        >
          <TriangleAlertIcon className="size-7" />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">Un problème est survenu</h1>
        <p className="max-w-md text-pretty text-muted-foreground">
          La page n&apos;a pas pu se charger. Vérifiez votre connexion puis réessayez.
        </p>
        {error?.digest && (
          <p className="font-mono text-xs text-muted-foreground">Référence&nbsp;: {error.digest}</p>
        )}
        <div className="mt-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button onClick={tryAgain}>Réessayer</Button>
          <Button variant="outline" asChild>
            <Link href={homeHref}>{homeLabel}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
