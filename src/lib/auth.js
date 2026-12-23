import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { authDb } from "@/lib/db";
import { sendPasswordReset } from "@/lib/mail";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password-rules";
import { COOKIE_PREFIX } from "@/lib/session-cookie";
import { siteUrl } from "@/lib/site-url";

const DAY = 60 * 60 * 24;

// Aucune route HTTP publique (/api/auth) : connexion, invitations et mots de passe passent
// uniquement par les Server Actions, qui limitent les tentatives et valident la saisie.
export const auth = betterAuth({
  database: prismaAdapter(authDb, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: siteUrl,
  telemetry: { enabled: false },
  advanced: { cookiePrefix: COOKIE_PREFIX },
  emailAndPassword: {
    enabled: true,
    // Pas d'inscription publique. La base la refuse aussi : un compte ne peut naître que d'une
    // invitation en cours.
    disableSignUp: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    resetPasswordTokenExpiresIn: 60 * 60,
    // Lien de réinitialisation utilisé : tous les appareils du membre sont déconnectés.
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, token }) {
      await sendPasswordReset({ email: user.email, url: `${siteUrl}/reset-password/${token}` });
    },
    async onPasswordReset({ user }) {
      await clearPasswordReminder(user.id);
    },
  },
  // Les jetons de réinitialisation sont gardés sous forme d'empreinte.
  verification: { storeIdentifier: "hashed" },
  session: { expiresIn: 14 * DAY, updateAge: DAY },
  user: {
    additionalFields: {
      // input: false : jamais modifiables depuis un formulaire.
      banned: { type: "boolean", input: false },
      mustChangePassword: { type: "boolean", input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        async before(session) {
          const user = await authDb.user.findUnique({
            where: { id: session.userId },
            select: { banned: true },
          });
          if (user?.banned) {
            throw new APIError("FORBIDDEN", { code: "BANNED_USER", message: "Ce compte est suspendu." });
          }
        },
      },
    },
  },
  // Doit rester le dernier plugin : il transmet les cookies depuis les Server Actions.
  plugins: [nextCookies()],
});

// Retire le rappel « mot de passe à changer » posé sur le compte de départ.
export async function clearPasswordReminder(userId) {
  await authDb.user.update({ where: { id: userId }, data: { mustChangePassword: false } });
}

// Nombre d'autres appareils où ce compte est connecté.
export function countOtherSessions({ user, session }) {
  return authDb.session.count({
    where: { userId: user.id, expiresAt: { gt: new Date() }, id: { not: session.id } },
  });
}
