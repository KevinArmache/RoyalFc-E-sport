import process from "node:process";
import { defineConfig } from "prisma/config";

// Prisma 7 ne charge plus les fichiers .env automatiquement.
try {
  process.loadEnvFile(".env.local");
} catch {
  // Aucun fichier en local : les variables viennent de l'environnement (Vercel).
}

// Les migrations utilisent le propriétaire de la base, jamais les rôles du site. Pas de helper
// env() : il lève une erreur si la variable manque, ce qui casserait `prisma generate` à
// l'installation alors qu'il n'a pas besoin de base.
function directUrl() {
  if (!process.env.DIRECT_URL) return undefined;
  const url = new URL(process.env.DIRECT_URL);
  // Un réseau lent ou une base Neon en veille dépassent les 5 s accordées par défaut.
  if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "30");
  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: directUrl() },
  migrations: {
    seed: "node prisma/seed.mjs",
  },
});
