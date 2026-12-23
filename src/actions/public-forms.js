"use server";

import { z } from "zod";
import { isWebUrl } from "@/cms/links";
import { UNAVAILABLE } from "@/lib/admin-action";
import { db } from "@/lib/db";
import { checkRateLimits, clientIp } from "@/lib/rate-limit";
import { getOpenOffers } from "@/lib/team-content";
import { emailSchema, nameSchema, parseForm } from "@/lib/validation";

// Formulaires ouverts à tous : contact et candidature. La base n'accepte d'un visiteur que l'ajout
// d'un message neuf, il ne peut en relire aucun. D'où createMany : create relirait la ligne ajoutée.

const messageSchema = z
  .string({ error: "Écrivez votre message." })
  .trim()
  .min(10, "Écrivez au moins une phrase.")
  .max(4000, "4000 caractères au maximum.");

const contactSchema = z.object({
  team: z.enum(["", "FOOTBALL", "ESPORT"], { error: "Choix invalide." }).transform((team) => team || null),
  name: nameSchema,
  email: emailSchema,
  subject: z.string({ error: "Indiquez un sujet." }).trim().min(2, "Indiquez un sujet.").max(120, "120 caractères au maximum."),
  message: messageSchema,
});

const optional = (max) => z.string().trim().max(max, `${max} caractères au maximum.`).default("");

const applicationSchema = z.object({
  team: z.enum(["FOOTBALL", "ESPORT"]),
  offer: optional(64),
  name: nameSchema,
  email: emailSchema,
  phone: optional(30).refine((phone) => !phone || /^\+?[\d\s().-]{6,}$/.test(phone), "Numéro de téléphone invalide."),
  role: optional(80),
  link: optional(500).refine((link) => !link || isWebUrl(link), "Indiquez une adresse complète, par exemple https://exemple.com"),
  message: messageSchema,
  consent: z.literal("on", { error: "Votre accord est nécessaire pour étudier la candidature." }),
});

// Un candidat mineur indique son représentant légal. La base l'exige aussi.
const minorSchema = applicationSchema.extend({
  minor: z.literal("on"),
  guardianName: optional(80).refine((name) => name.length >= 2, "Indiquez le nom de votre représentant légal."),
  guardianContact: optional(120).refine((contact) => contact.length >= 6, "Indiquez son téléphone ou son adresse e-mail."),
});

// Saisie renvoyée au formulaire en cas d'erreur : rien n'est à retaper.
const typed = (formData) =>
  Object.fromEntries([...formData].filter(([name, value]) => typeof value === "string" && !name.startsWith("$")));

// Contrôles communs, puis enregistrement. Le champ « website » est invisible : seul un robot le
// remplit, et il reçoit la même réponse qu'un visiteur.
async function receive(formData, schema, success, save) {
  const { data, errors } = parseForm(schema, formData);
  const values = typed(formData);
  if (errors) return { errors, values, message: "Vérifiez les champs signalés." };
  if (formData.get("website")) return { success };

  const blocked = await checkRateLimits({ contactSender: data.email, contactIp: await clientIp() });
  if (blocked) return { message: blocked, values };
  try {
    await save(data);
    return { success };
  } catch (error) {
    console.error("[formulaire public]", error);
    return { message: UNAVAILABLE, values };
  }
}

export async function sendContactAction(_previous, formData) {
  return receive(formData, contactSchema, "Votre message est bien arrivé. Nous vous répondrons par e-mail.", (data) =>
    db.contactMessage.createMany({ data: [data] }),
  );
}

export async function sendApplicationAction(_previous, formData) {
  const schema = formData.get("minor") ? minorSchema : applicationSchema;
  return receive(formData, schema, "Votre candidature est bien arrivée. Nous vous répondrons par e-mail.", async (data) => {
    const { team, offer, name, email, phone, role, link, message, minor, guardianName = null, guardianContact = null } = data;
    // Le titre vient de l'offre publiée, jamais du formulaire.
    const chosen = offer ? (await getOpenOffers(team)).find(({ id }) => id === offer) : null;
    await db.application.createMany({
      data: [{
        team, name, email, message,
        offerTitle: chosen?.title ?? null,
        phone: phone || null,
        role: role || null,
        links: link ? [{ label: "Lien du candidat", url: link }] : [],
        isMinor: Boolean(minor),
        guardianName,
        guardianContact,
        consentAt: new Date(),
      }],
    });
  });
}
