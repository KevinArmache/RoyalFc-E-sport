"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/actions/auth";
import { NewPasswordFields } from "@/components/new-password-fields";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";

export function ResetPasswordForm({ token }) {
  const [state, action] = useActionState(resetPasswordAction, null);

  return (
    <ActionForm state={state} action={action}>
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields label="Nouveau mot de passe" errors={state?.errors} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Enregistrement...">
        Enregistrer le mot de passe
      </SubmitButton>
    </ActionForm>
  );
}
