"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { asAdmin, SIGNED_OUT, UNAVAILABLE } from "@/lib/admin-action";
import { auth, clearPasswordReminder } from "@/lib/auth";
import { getSession } from "@/lib/dal";
import { checkRateLimits } from "@/lib/rate-limit";
import { nameSchema, newPasswordSchema, parseForm } from "@/lib/validation";

export async function renameAction(_previous, formData) {
  const { data, errors } = parseForm(z.object({ name: nameSchema }), formData);
  if (errors) return { errors, values: { name: String(formData.get("name") ?? "") } };

  const result = await asAdmin("nom", async (tx, session) => {
    await tx.user.updateMany({ where: { id: session.user.id }, data: { name: data.name } });
    return { success: "Nom enregistré.", values: data };
  });
  refresh();
  return result;
}

export async function changePasswordAction(_previous, formData) {
  const session = await getSession();
  if (!session) return { message: SIGNED_OUT };

  const schema = newPasswordSchema.safeExtend({
    current: z.string({ error: "Indiquez votre mot de passe actuel." }).min(1, "Indiquez votre mot de passe actuel."),
  });
  const { data, errors } = parseForm(schema, formData);
  if (errors) return { errors };
  if (data.current === data.password) return { errors: { password: "Choisissez un mot de passe différent de l'actuel." } };

  const blocked = await checkRateLimits({ password: session.user.id });
  if (blocked) return { message: blocked };

  try {
    await auth.api.changePassword({
      body: { currentPassword: data.current, newPassword: data.password, revokeOtherSessions: true },
      headers: await headers(),
    });
    await clearPasswordReminder(session.user.id);
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "INVALID_PASSWORD") {
      return { errors: { current: "Mot de passe actuel incorrect." } };
    }
    console.error("[mot de passe]", error);
    return { message: UNAVAILABLE };
  }
  refresh();
  return { success: "Mot de passe changé. Vos autres appareils sont déconnectés." };
}

export async function signOutOthersAction() {
  const session = await getSession();
  if (!session) return { message: SIGNED_OUT };

  try {
    await auth.api.revokeOtherSessions({ headers: await headers() });
  } catch (error) {
    console.error("[sessions]", error);
    return { message: UNAVAILABLE };
  }
  refresh();
  return { success: "Vos autres appareils sont déconnectés." };
}
