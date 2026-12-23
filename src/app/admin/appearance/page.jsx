import { PageHeader } from "@/components/admin/page-header";
import { completeColors, PALETTES } from "@/cms/palettes";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { PalettesEditor } from "./palettes-editor";

export const metadata = { title: "Apparence", description: "Les couleurs des deux sections, en clair et en sombre." };

export default async function AppearancePage() {
  const session = await requireAdmin();
  const rows = await withAdmin(session, (tx) => tx.themePalette.findMany({ where: { version: "DRAFT" } }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Apparence">
        Chaque section a deux palettes, que le visiteur choisit avec le bouton clair ou sombre. Le contraste est
        contrôlé : un texte illisible ne peut pas être enregistré.
      </PageHeader>
      <PalettesEditor
        palettes={PALETTES.map(({ id, label }) => {
          const row = rows.find((item) => item.id === id);
          return {
            id,
            label,
            colors: completeColors(id, row?.colors),
            updatedAt: row?.updatedAt.toISOString() ?? null,
            hasChanges: row?.hasChanges ?? false,
            publishedAt: row ? row.publishedAt : true,
          };
        })}
      />
    </div>
  );
}
