"use client";

import { useActionState } from "react";
import { inviteMemberAction, renewInvitationAction, revokeInvitationAction } from "@/actions/members";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CopyField } from "@/components/admin/copy-field";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function Invitations({ invitations }) {
  // Un seul résultat affiché, que le lien vienne du formulaire ou du bouton « Nouveau lien ».
  const [state, run] = useActionState(
    (previous, input) =>
      input instanceof FormData ? inviteMemberAction(previous, input) : renewInvitationAction(input),
    null,
  );

  return (
    <div className="flex flex-col gap-6">
      <ActionForm state={state} action={run}>
        {state?.url && (
          <CopyField
            label="Lien d'invitation"
            value={state.url}
            hint={
              state.sent
                ? "Si l'e-mail n'arrive pas, transmettez ce lien vous-même. Il ne sera plus affiché ensuite."
                : "Transmettez-le vous-même, par WhatsApp par exemple. Il ne sera plus affiché ensuite."
            }
          />
        )}
        <Field label="Adresse e-mail" error={state?.errors?.email}>
          {(field) => (
            <Input
              {...field}
              name="email"
              type="email"
              autoComplete="off"
              placeholder="prenom@exemple.com"
              defaultValue={state?.values?.email}
              required
            />
          )}
        </Field>
        <SubmitButton pendingLabel="Création du lien...">Inviter</SubmitButton>
      </ActionForm>

      {invitations.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-border pt-6">
          <h3 className="font-bold tracking-tight">Invitations en attente</h3>
          <ul className="divide-y divide-border">
            {invitations.map(({ id, email, expired, detail }) => (
              <li key={id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span className="min-w-0 break-words">{email}</span>
                  {expired && <Badge variant="outline">Expirée</Badge>}
                </p>
                <p className="text-xs text-muted-foreground">{detail}</p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton action={() => run(id)} variant="outline" size="sm">
                    Nouveau lien
                  </ActionButton>
                  <ConfirmButton
                    action={() => revokeInvitationAction(id)}
                    title="Annuler cette invitation ?"
                    description={`Le lien envoyé à ${email} ne fonctionnera plus.`}
                    confirmLabel="Annuler l'invitation"
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                  >
                    Annuler
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
