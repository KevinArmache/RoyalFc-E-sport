import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { hashPassword } from "better-auth/crypto";
import { authDb } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";

export const INVITATION_DAYS = 7;

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

// Nouveau lien : le jeton n'existe que dans l'adresse, la base n'en garde que l'empreinte.
export function newInvitationToken() {
  const token = randomBytes(32).toString("base64url");
  return {
    url: `${siteUrl}/invite/${token}`,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + INVITATION_DAYS * 24 * 60 * 60 * 1000),
  };
}

function findPending(client, token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  return client.invitation.findFirst({
    where: { tokenHash: hashToken(token), acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, email: true },
  });
}

// Invitation encore valable, ou null si elle a expiré, déjà servi ou été annulée.
export async function findInvitation(token) {
  // La date du jour est lue à la visite, jamais figée dans une page préparée à l'avance.
  await io();
  return findPending(authDb, token);
}

// Crée le compte et marque l'invitation comme utilisée, ensemble ou pas du tout. Renvoie
// l'adresse du nouveau membre, ou null si le lien n'est plus valable.
export async function acceptInvitation({ token, name, password }) {
  // Calculé avant la transaction : l'empreinte est lente par conception.
  const hash = await hashPassword(password);

  try {
    return await authDb.$transaction(
      async (tx) => {
        const invitation = await findPending(tx, token);
        if (!invitation) return null;

        const user = await tx.user.create({
          data: { name, email: invitation.email, emailVerified: true },
        });
        await tx.account.create({
          data: { userId: user.id, accountId: user.id, providerId: "credential", password: hash },
        });
        const { count } = await tx.invitation.updateMany({
          where: { id: invitation.id, acceptedAt: null, revokedAt: null },
          data: { acceptedAt: new Date() },
        });
        // Utilisée ou annulée entre-temps : tout est annulé.
        if (count !== 1) throw new InvitationUsedError();
        return user.email;
      },
      { maxWait: 20_000, timeout: 20_000 },
    );
  } catch (error) {
    // P2002 : le même lien a été validé deux fois en même temps, l'adresse existe déjà.
    if (error instanceof InvitationUsedError || error?.code === "P2002") return null;
    throw error;
  }
}

class InvitationUsedError extends Error {}
