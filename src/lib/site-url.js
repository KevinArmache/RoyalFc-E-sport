// Adresse publique du site, sans barre finale. Utilisable côté serveur et client.
// Sans réglage sur Vercel, l'adresse de production du projet est reprise.
const vercelHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_APP_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
).origin;
