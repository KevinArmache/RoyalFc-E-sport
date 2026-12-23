"use client";

import { useActionState } from "react";
import { acceptInvitationAction } from "@/actions/auth";
import { NewPasswordFields } from "@/components/new-password-fields";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function InviteForm({ token, email }) {
  const [state, action] = useActionState(acceptInvitationAction, null);

  return (
    <ActionForm state={state} action={action}>
      <input type="hidden" name="token" value={token} />
      {/* Pour que le navigateur enregistre le mot de passe avec la bonne adresse. */}
      <input type="hidden" name="username" value={email} autoComplete="username" />
      <Field label="Votre nom" error={state?.errors?.name}>
        {(field) => (
          <Input {...field} name="name" autoComplete="name" defaultValue={state?.values?.name} required />
        )}
      </Field>
      <NewPasswordFields errors={state?.errors} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Création...">
        Créer mon accès
      </SubmitButton>
    </ActionForm>
  );
}
