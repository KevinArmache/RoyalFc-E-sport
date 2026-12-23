"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { asAdmin } from "@/lib/admin-action";
import { INVITATION_DAYS, newInvitationToken } from "@/lib/invitations";
import { sendInvitation } from "@/lib/mail";
import { emailSchema, idSchema, parseForm } from "@/lib/validation";

const GONE = "Cet élément a changé entre-temps. La liste vient d'être mise à jour.";

const pending = { acceptedAt: null, revokedAt: null };

// Crée une invitation. Une seule reste valable par adresse : les précédentes sont annulées.
async function createInvitation(tx, session, email) {
  const { url, tokenHash, expiresAt } = newInvitationToken();
  await tx.invitation.updateMany({ where: { email, ...pending }, data: { revokedAt: new Date() } });
  await tx.invitation.create({ data: { email, tokenHash, expiresAt, invitedById: session.user.id } });
  return { email, url };
}

// Envoie l'e-mail une fois l'invitation enregistrée, et prépare la réponse affichée. Le lien
// n'apparaît qu'ici : la base n'en garde que l'empreinte.
async function deliver(result) {
  if (!result.invitation) return result;
  const { email, url } = result.invitation;
  const sent = await sendInvitation({ email, url, days: INVITATION_DAYS });
  refresh();
  return { success: sent ? `Invitation envoyée à ${email}.` : `Invitation créée pour ${email}.`, sent, email, url };
}

export async function inviteMemberAction(_previous, formData) {
  const { data, errors } = parseForm(z.object({ email: emailSchema }), formData);
  if (errors) return { errors, values: { email: String(formData.get("email") ?? "") } };

  const result = await asAdmin("invitation", async (tx, session) => {
    const member = await tx.user.findUnique({ where: { email: data.email }, select: { id: true } });
    if (member) return { errors: { email: "Cette personne est déjà administrateur." }, values: data };
    return { invitation: await createInvitation(tx, session, data.email) };
  });
  return deliver(result);
}

export async function renewInvitationAction(invitationId) {
  const id = idSchema.safeParse(invitationId);
  if (!id.success) return { message: GONE };

  const result = await asAdmin("nouveau lien", async (tx, session) => {
    const invitation = await tx.invitation.findFirst({ where: { id: id.data, ...pending } });
    if (!invitation) return { message: GONE };
    return { invitation: await createInvitation(tx, session, invitation.email) };
  });
  if (result.message) refresh();
  return deliver(result);
}

export async function revokeInvitationAction(invitationId) {
  const id = idSchema.safeParse(invitationId);
  if (!id.success) return { message: GONE };

  const result = await asAdmin("annulation d'invitation", async (tx) => {
    const { count } = await tx.invitation.updateMany({
      where: { id: id.data, ...pending },
      data: { revokedAt: new Date() },
    });
    return count ? { success: "Invitation annulée. Son lien ne fonctionne plus." } : { message: GONE };
  });
  refresh();
  return result;
}

export async function setSuspendedAction(memberId, suspended) {
  const parsed = z.object({ id: idSchema, suspended: z.boolean() }).safeParse({ id: memberId, suspended });
  if (!parsed.success) return { message: GONE };

  const result = await asAdmin("suspension", async (tx, session) => {
    if (parsed.data.id === session.user.id) return { message: "Vous ne pouvez pas suspendre votre propre compte." };
    const { count } = await tx.user.updateMany({
      where: { id: parsed.data.id },
      data: { banned: parsed.data.suspended },
    });
    if (!count) return { message: GONE };
    return { success: parsed.data.suspended ? "Compte suspendu et déconnecté partout." : "Compte réactivé." };
  });
  refresh();
  return result;
}

export async function removeMemberAction(memberId) {
  const id = idSchema.safeParse(memberId);
  if (!id.success) return { message: GONE };

  const result = await asAdmin("retrait", async (tx, session) => {
    if (id.data === session.user.id) return { message: "Vous ne pouvez pas retirer votre propre compte." };
    const { count } = await tx.user.deleteMany({ where: { id: id.data } });
    return count ? { success: "Administrateur retiré." } : { message: GONE };
  });
  refresh();
  return result;
}
