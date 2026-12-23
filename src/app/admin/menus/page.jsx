import { PageHeader } from "@/components/admin/page-header";
import { PreviewButton } from "@/components/admin/preview-button";
import { toFormValues } from "@/cms/fields";
import { MENU_ITEM_FIELDS, MENUS } from "@/cms/menus";
import { loadMenu } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { MenusEditor } from "./menus-editor";

export const metadata = { title: "Menus", description: "Les liens de l'en-tête et du pied de page." };

export default async function MenusPage() {
  const session = await requireAdmin();
  const menus = await withAdmin(session, async (tx) => {
    const list = [];
    for (const [key, { label }] of Object.entries(MENUS)) {
      const items = await loadMenu(tx, "DRAFT", key);
      list.push({
        key,
        label,
        items: items.map((item) => ({
          id: item.id,
          label: item.label,
          href: item.href,
          visible: item.visible,
          values: toFormValues(MENU_ITEM_FIELDS, item),
          updatedAt: item.updatedAt?.toISOString() ?? null,
          hasChanges: item.hasChanges ?? false,
          publishedAt: item.updatedAt ? item.publishedAt : true,
        })),
      });
    }
    return list;
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Menus">
        Les liens en haut de chaque section et dans le pied de page. Glissez-les pour changer leur ordre.
      </PageHeader>
      <div>
        <PreviewButton path="/football">Aperçu du site</PreviewButton>
      </div>
      <MenusEditor menus={menus} />
    </div>
  );
}
