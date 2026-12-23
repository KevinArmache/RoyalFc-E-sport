import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// Session en cours, ou null. Une seule lecture en base par requête. Le cookie vient de cookies() :
// après un changement de mot de passe, headers() garderait l'ancienne session, déjà fermée.
export const getSession = cache(async () => {
  const cookie = (await cookies()).toString();
  // Better Auth compare la date d'expiration à l'heure qu'il est : lue à la visite, jamais dans une
  // page préparée à l'avance.
  await io();
  return auth.api.getSession({ headers: new Headers({ cookie }) });
});

// À appeler en tête de chaque page du dashboard : la mise en page et le proxy ne protègent rien.
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

// Ouvre la base au nom de l'administrateur connecté. Son jeton de session est transmis à
// Postgres, qui vérifie lui-même qu'il est valable : les règles d'accès (RLS) s'appliquent à
// tout ce que fait `run`. Ces requêtes réussissent ensemble ou sont annulées ensemble.
export function withAdmin(session, run) {
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT set_config('app.session_token', ${session.session.token}, true)`;
      return run(tx);
    },
    { maxWait: 20_000, timeout: 20_000 },
  );
}
