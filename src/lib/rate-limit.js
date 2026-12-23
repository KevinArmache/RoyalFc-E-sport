import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

const MINUTE = 60;

// Les réseaux mobiles partagent une même adresse IP entre de nombreuses personnes : les limites
// par IP restent larges, celles par compte sont plus strictes.
export const RATE_LIMITS = {
  loginAccount: { max: 8, seconds: 15 * MINUTE },
  loginIp: { max: 60, seconds: 15 * MINUTE },
  resetAccount: { max: 3, seconds: 60 * MINUTE },
  resetIp: { max: 20, seconds: 60 * MINUTE },
  password: { max: 8, seconds: 15 * MINUTE },
  invitationIp: { max: 30, seconds: 15 * MINUTE },
  // Formulaires publics.
  contactSender: { max: 4, seconds: 60 * MINUTE },
  contactIp: { max: 40, seconds: 60 * MINUTE },
};

// Adresse transmise par l'hébergeur (première de la chaîne).
export async function clientIp() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "inconnue";
}

// Ni e-mail ni adresse IP dans la base, seulement leur empreinte. Calculée avec la clé secrète du
// site : sans elle, on ne peut pas retrouver une adresse en les essayant toutes.
function limitKey(name, subject) {
  return `${name}:${createHmac("sha256", process.env.BETTER_AUTH_SECRET).update(subject).digest("hex").slice(0, 32)}`;
}

// Compte une tentative pour chaque limite. Renvoie le message à afficher, ou null si tout passe.
// Si le compteur est en panne, la tentative passe : mieux vaut une connexion non limitée qu'un
// dashboard fermé à tout le monde.
export async function checkRateLimits(subjects) {
  const results = await Promise.all(
    Object.entries(subjects).map(async ([name, subject]) => {
      const { max, seconds } = RATE_LIMITS[name];
      try {
        const [row] = await db.$queryRaw`
          SELECT allowed, retry_after_seconds
          FROM app.consume_rate_limit(${limitKey(name, subject)}, ${max}::integer, ${seconds}::integer)`;
        return row.allowed ? 0 : row.retry_after_seconds;
      } catch (error) {
        console.error("[limite] Compteur de tentatives indisponible", error);
        return 0;
      }
    }),
  );

  const wait = Math.max(...results);
  if (wait === 0) return null;
  const minutes = Math.ceil(wait / MINUTE);
  return `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`;
}

// Remet un compteur à zéro, par exemple après une connexion réussie.
export async function resetRateLimit(name, subject) {
  try {
    await db.$queryRaw`SELECT app.reset_rate_limit(${limitKey(name, subject)})::text`;
  } catch (error) {
    console.error("[limite] Compteur de tentatives indisponible", error);
  }
}
