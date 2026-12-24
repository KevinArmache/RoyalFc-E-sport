// Adresse publique du site, sans barre finale. Utilisable côté serveur et client.
// Sans réglage sur Vercel, l'adresse de production du projet est reprise. Une adresse de développement
// recopiée par erreur dans les réglages de Vercel ne compte pas : Google, les partages et les e-mails
// enverraient les visiteurs vers leur propre ordinateur.
export function pickSiteUrl(chosen, vercelHost) {
  const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(chosen ?? "");
  const fallback = vercelHost ? `https://${vercelHost}` : "http://localhost:3000";
  return new URL(chosen && !(local && vercelHost) ? chosen : fallback).origin;
}

export const siteUrl = pickSiteUrl(process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL);
