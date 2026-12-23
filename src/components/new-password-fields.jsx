"use client";

import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { PASSWORD_HINT } from "@/lib/password-rules";

// Nouveau mot de passe saisi deux fois : invitation, réinitialisation et page « Mon compte ».
export function NewPasswordFields({ errors, label = "Mot de passe" }) {
  return (
    <>
      <Field label={label} error={errors?.password} hint={PASSWORD_HINT}>
        {(field) => <PasswordInput {...field} name="password" autoComplete="new-password" required />}
      </Field>
      <Field label="Confirmation du mot de passe" error={errors?.confirmation}>
        {(field) => <PasswordInput {...field} name="confirmation" autoComplete="new-password" required />}
      </Field>
    </>
  );
}
