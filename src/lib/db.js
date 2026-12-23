import "server-only";

import { PrismaClient } from "@prisma/client";
import { SteadyNeon } from "@/lib/neon-adapter";

// Deux connexions pour deux rôles Postgres aux droits limités. Le propriétaire de la base
// contourne les règles d'accès (RLS) : lancé avec lui par erreur, le site s'arrête ici.
function connect(variable, role) {
  const value = process.env[variable];
  if (!value) throw new Error(`Variable ${variable} absente (voir .env.example).`);
  if (new URL(value).username !== role) {
    throw new Error(`${variable} doit utiliser le rôle ${role}, soumis aux règles d'accès.`);
  }
  return new PrismaClient({
    adapter: new SteadyNeon({
      connectionString: value,
      connectionTimeoutMillis: 20_000,
      // Une connexion sert encore au clic suivant : en ouvrir une nouvelle prend jusqu'à une seconde.
      idleTimeoutMillis: 60_000,
    }),
  });
}

// Gardées entre deux rechargements à chaud : sinon chaque modification du code en
// développement ouvrirait de nouvelles connexions.
const clients = (globalThis.__rfcClients ??= {});

// Le site. Sans session transmise (voir withAdmin dans dal.js), il lit comme un visiteur :
// les contenus publiés seulement.
export const db = (clients.db ??= connect("DATABASE_URL", "rfc_app"));

// Comptes, sessions et invitations. Réservé à auth.js et invitations.js.
export const authDb = (clients.authDb ??= connect("AUTH_DATABASE_URL", "rfc_auth"));
