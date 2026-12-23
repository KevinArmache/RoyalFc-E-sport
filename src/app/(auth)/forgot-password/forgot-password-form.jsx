"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/actions/auth";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, null);

  return (
    <ActionForm state={state} action={action}>
      <Field label="Adresse e-mail" error={state?.errors?.email}>
        {(field) => (
          <Input
            {...field}
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={state?.values?.email}
            required
          />
        )}
      </Field>
      <SubmitButton size="lg" className="w-full" pendingLabel="Envoi...">
        Recevoir un lien
      </SubmitButton>
    </ActionForm>
  );
}
