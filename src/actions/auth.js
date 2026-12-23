"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { UNAVAILABLE } from "@/lib/admin-action";
import { auth } from "@/lib/auth";
import { acceptInvitation } from "@/lib/invitations";
import { canSendMail } from "@/lib/mail";
import { checkRateLimits, clientIp, resetRateLimit } from "@/lib/rate-limit";
import { safeRedirectPath } from "@/lib/redirect";
import { emailSchema, nameSchema, newPasswordSchema, parseForm } from "@/lib/validation";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Indiquez votre mot de passe.").max(128, "Mot de passe trop long."),
});

// Ouvre la session et pose le cookie. Renvoie le message d'erreur à afficher, ou null.
async function signIn(email, password) {
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
    return null;
  } catch (error) {
    if (!(error instanceof APIError)) {
      console.error("[connexion]", error);
      return UNAVAILABLE;
    }
    if (error.body?.code === "BANNED_USER") return "Ce compte est suspendu. Contactez un administrateur.";
    if (error.status === "UNAUTHORIZED") return "Adresse e-mail ou mot de passe incorrect.";
    console.error("[connexion]", error);
    return UNAVAILABLE;
  }
}

export async function loginAction(_previous, formData) {
  const { data, errors } = parseForm(loginSchema, formData);
  const values = { email: String(formData.get("email") ?? "") };
  if (errors) return { errors, values };

  const blocked = await checkRateLimits({ loginAccount: data.email, loginIp: await clientIp() });
  if (blocked) return { message: blocked, values };

  const message = await signIn(data.email, data.password);
  if (message) return { message, values };

  await resetRateLimit("loginAccount", data.email);
  redirect(safeRedirectPath(formData.get("next")));
}

export async function logoutAction() {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    // Session déjà fermée ailleurs : la page de connexion s'affiche de toute façon.
    if (!(error instanceof APIError)) console.error("[déconnexion]", error);
  }
  redirect("/login");
}

export async function forgotPasswordAction(_previous, formData) {
  const { data, errors } = parseForm(z.object({ email: emailSchema }), formData);
  if (errors) return { errors, values: { email: String(formData.get("email") ?? "") } };
  if (!canSendMail) return { message: "L'envoi d'e-mails n'est pas encore activé." };

  const blocked = await checkRateLimits({ resetAccount: data.email, resetIp: await clientIp() });
  if (blocked) return { message: blocked };

  // Traité après la réponse : ni le message ni sa durée ne révèlent si l'adresse a un compte.
  after(async () => {
    try {
      await auth.api.requestPasswordReset({ body: { email: data.email } });
    } catch (error) {
      console.error("[mot de passe oublié]", error);
    }
  });
  return { success: "Si cette adresse a un accès au dashboard, un lien vient de lui être envoyé." };
}

export async function resetPasswordAction(_previous, formData) {
  const { data, errors } = parseForm(newPasswordSchema, formData);
  if (errors) return { errors };

  const blocked = await checkRateLimits({ resetIp: await clientIp() });
  if (blocked) return { message: blocked };

  try {
    await auth.api.resetPassword({
      body: { newPassword: data.password, token: String(formData.get("token") ?? "") },
    });
  } catch (error) {
    if (error instanceof APIError && error.status === "BAD_REQUEST") {
      return { message: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau." };
    }
    console.error("[nouveau mot de passe]", error);
    return { message: UNAVAILABLE };
  }
  redirect("/login?reset=1");
}

export async function acceptInvitationAction(_previous, formData) {
  const { data, errors } = parseForm(newPasswordSchema.safeExtend({ name: nameSchema }), formData);
  const values = { name: String(formData.get("name") ?? "") };
  if (errors) return { errors, values };

  const blocked = await checkRateLimits({ invitationIp: await clientIp() });
  if (blocked) return { message: blocked, values };

  let email;
  try {
    email = await acceptInvitation({ token: formData.get("token"), name: data.name, password: data.password });
  } catch (error) {
    console.error("[invitation]", error);
    return { message: UNAVAILABLE, values };
  }
  if (!email) {
    return { message: "Cette invitation a expiré ou a déjà servi. Demandez un nouveau lien.", values };
  }

  // Compte créé. Si l'ouverture de session échoue, la page de connexion prend le relais.
  redirect((await signIn(email, data.password)) ? "/login" : "/admin");
}
