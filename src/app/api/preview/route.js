import { draftMode } from "next/headers";
import { getSession } from "@/lib/dal";
import { safeRedirectPath } from "@/lib/redirect";

// Active ou quitte l'aperçu des brouillons, puis ouvre la page demandée. En POST seulement : un
// autre site ne peut pas l'activer (le cookie de session n'accompagne pas ses formulaires).
export async function POST(request) {
  const form = await request.formData();
  const path = safeRedirectPath(form.get("path"), "/");
  const draft = await draftMode();

  if (form.get("off") === "1") {
    draft.disable();
    return go(path);
  }
  if (!(await getSession())) return go("/login");
  draft.enable();
  return go(path);
}

// 303 : le navigateur ouvre la page en GET, avec un chargement complet et donc sans cache.
const go = (location) => new Response(null, { status: 303, headers: { Location: location } });
