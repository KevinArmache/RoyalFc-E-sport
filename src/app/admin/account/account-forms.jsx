"use client";

import { useActionState } from "react";
import { changePasswordAction, renameAction } from "@/actions/account";
import { NewPasswordFields } from "@/components/new-password-fields";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";

export function NameForm({ name }) {
  const [state, action] = useActionState(renameAction, null);

  return (
    <ActionForm state={state} action={action}>
      <Field label="Votre nom" error={state?.errors?.name}>
        {(field) => (
          <Input {...field} name="name" autoComplete="name" defaultValue={state?.values?.name ?? name} required />
        )}
      </Field>
      <SubmitButton className="self-start" pendingLabel="Enregistrement...">
        Enregistrer
      </SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm({ email }) {
  const [state, action] = useActionState(changePasswordAction, null);

  return (
    <ActionForm state={state} action={action}>
      {/* Pour que le navigateur enregistre le nouveau mot de passe avec la bonne adresse. */}
      <input type="hidden" name="username" value={email} autoComplete="username" />
      <Field label="Mot de passe actuel" error={state?.errors?.current}>
        {(field) => <PasswordInput {...field} name="current" autoComplete="current-password" required />}
      </Field>
      <NewPasswordFields label="Nouveau mot de passe" errors={state?.errors} />
      <SubmitButton className="self-start" pendingLabel="Enregistrement...">
        Changer le mot de passe
      </SubmitButton>
    </ActionForm>
  );
}
