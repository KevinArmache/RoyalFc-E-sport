import "server-only";

import { unstable_rethrow } from "next/navigation";
import { getSession, withAdmin } from "@/lib/dal";

export const SIGNED_OUT = "Votre session a pris fin. Reconnectez-vous dans un autre onglet, puis réessayez.";
export const UNAVAILABLE = "Un problème est survenu. Réessayez dans un instant.";

const describeError = (error) => `${error?.code} ${error?.message} ${JSON.stringify(error?.meta ?? "")}`;

// La base a refusé l'écriture : règle d'accès, colonne protégée ou déclencheur (42501).
export function isRefusedByDatabase(error) {
  return /42501|row-level security|permission denied/i.test(describeError(error));
}

// Refus de la base qui s'expliquent : contenu encore utilisé ou pas encore publié, doublon.
export function explainDatabaseError(error) {
  const text = describeError(error);
  if (/23503|23001|P2003|foreign key|RESTRICT/i.test(text)) {
    return "Ce contenu est relié à un autre. Pour publier, mettez d'abord en ligne le jeu, le joueur ou le tournoi choisi. Pour dépublier ou supprimer, commencez par les contenus qui l'utilisent.";
  }
  if (/23505|P2002|unique constraint/i.test(text)) {
    return "Un autre contenu utilise déjà cette adresse. Choisissez-en une autre.";
  }
  return null;
}

// Cadre commun des Server Actions du dashboard : vérifie la session, ouvre la base au nom de
// l'administrateur, puis traduit les erreurs. `run` renvoie { success } ou { message }.
export async function asAdmin(label, run) {
  try {
    const session = await getSession();
    if (!session) return { message: SIGNED_OUT };
    return await withAdmin(session, (tx) => run(tx, session));
  } catch (error) {
    unstable_rethrow(error);
    if (isRefusedByDatabase(error)) return { message: "Cette action n'est pas autorisée." };
    const explanation = explainDatabaseError(error);
    if (explanation) return { message: explanation };
    console.error(`[dashboard] ${label}`, error);
    return { message: UNAVAILABLE };
  }
}
