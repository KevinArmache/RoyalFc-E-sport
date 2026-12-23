"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/actions/auth";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";

export function LoginForm({ next }) {
  const [state, action] = useActionState(loginAction, null);

  return (
    <ActionForm state={state} action={action}>
      <input type="hidden" name="next" value={next} />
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
      <Field
        label="Mot de passe"
        error={state?.errors?.password}
        aside={
          <Link
            href="/forgot-password"
            className="-my-3 py-3 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Mot de passe oublié ?
          </Link>
        }
      >
        {(field) => <PasswordInput {...field} name="password" autoComplete="current-password" required />}
      </Field>
      <SubmitButton size="lg" className="w-full" pendingLabel="Connexion...">
        Se connecter
      </SubmitButton>
    </ActionForm>
  );
}
