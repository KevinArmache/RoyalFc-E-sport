// Règles de saisie partagées par les Server Actions.

import { z } from "zod";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/password-rules";

export const emailSchema = z
  .string({ error: "Indiquez une adresse e-mail." })
  .trim()
  .toLowerCase()
  .min(1, "Indiquez une adresse e-mail.")
  .max(254, "Adresse e-mail trop longue.")
  .pipe(z.email("Adresse e-mail invalide."));

export const passwordSchema = z
  .string({ error: "Choisissez un mot de passe." })
  .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`)
  .max(PASSWORD_MAX, `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX} caractères.`)
  .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre.");

export const nameSchema = z
  .string({ error: "Indiquez un nom." })
  .trim()
  .min(2, "Indiquez un nom d'au moins 2 caractères.")
  .max(80, "Le nom ne doit pas dépasser 80 caractères.");

export const idSchema = z.string().min(1).max(64);

// Nouveau mot de passe saisi deux fois.
export const newPasswordSchema = z
  .object({ password: passwordSchema, confirmation: z.string({ error: "Confirmez le mot de passe." }) })
  .refine((data) => data.password === data.confirmation, {
    path: ["confirmation"],
    message: "Les deux mots de passe sont différents.",
  });

// Valide un formulaire. Renvoie { data } ou { errors: { champ: "message" } }.
export function parseForm(schema, formData) {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success) return { data: result.data };

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field !== undefined) errors[field] ??= issue.message;
  }
  return { errors };
}
