"use client";

import { discardAction } from "@/actions/content";
import { saveSettingsAction } from "@/actions/site";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RecordForm } from "@/components/admin/record-form";
import { SETTINGS_GROUPS } from "@/cms/settings";

export function SettingsForm({ values, updatedAt, hasChanges, context }) {
  return (
    <RecordForm groups={SETTINGS_GROUPS} values={values} updatedAt={updatedAt} context={context} onSave={saveSettingsAction}>
      {hasChanges && (
        <ConfirmButton
          action={() => discardAction("settings", "site")}
          title="Abandonner les modifications ?"
          description="Les réglages redeviennent ceux du site."
          confirmLabel="Abandonner"
          variant="ghost"
        >
          Abandonner
        </ConfirmButton>
      )}
    </RecordForm>
  );
}
