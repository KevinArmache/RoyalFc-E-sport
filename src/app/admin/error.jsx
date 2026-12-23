"use client";

import { ErrorState } from "@/components/error-state";

// Erreur dans un écran du dashboard : l'en-tête et le menu restent affichés.
export default function AdminErrorPage({ error, retry }) {
  return <ErrorState error={error} retry={retry} homeHref="/admin" homeLabel="Vue d'ensemble" />;
}
