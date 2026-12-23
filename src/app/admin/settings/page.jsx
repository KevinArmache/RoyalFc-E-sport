import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { toFormValues } from "@/cms/fields";
import { SETTINGS_FIELDS } from "@/cms/settings";
import { loadFormContext } from "@/lib/admin-data";
import { loadSettings } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Réglages", description: "Contact, réseaux, logos et fuseau horaire." };

export default async function SettingsPage() {
  const session = await requireAdmin();
  const { row, context } = await withAdmin(session, async (tx) => {
    const settings = await loadSettings(tx, "DRAFT");
    return { row: settings, context: await loadFormContext(tx, [{ fields: SETTINGS_FIELDS, row: settings }]) };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Réglages">
        Les informations communes aux deux sections.
      </PageHeader>
      {row.updatedAt && (
        <div>
          <StatusBadge row={row} />
        </div>
      )}
      <SettingsForm
        values={toFormValues(SETTINGS_FIELDS, row)}
        updatedAt={row.updatedAt?.toISOString() ?? null}
        hasChanges={row.hasChanges ?? false}
        context={context}
      />
    </div>
  );
}
