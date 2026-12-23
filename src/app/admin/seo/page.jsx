import { PageHeader } from "@/components/admin/page-header";
import { toFormValues } from "@/cms/fields";
import { PAGES, SEO_FIELDS } from "@/cms/pages";
import { loadFormContext } from "@/lib/admin-data";
import { loadSeo } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { siteUrl } from "@/lib/site-url";
import { SeoEditor } from "./seo-editor";

export const metadata = { title: "Google et partage", description: "Titres, descriptions et images de partage." };

export default async function SeoPage() {
  const session = await requireAdmin();
  const { pages, context } = await withAdmin(session, async (tx) => {
    const rows = [];
    for (const page of Object.keys(PAGES)) rows.push({ page, row: await loadSeo(tx, "DRAFT", page) });
    return { pages: rows, context: await loadFormContext(tx, rows.map(({ row }) => ({ fields: SEO_FIELDS, row }))) };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Google et partage">
        Ce que Google affiche dans ses résultats, et l&apos;image qui accompagne un lien envoyé sur WhatsApp ou Facebook.
      </PageHeader>
      <SeoEditor
        context={context}
        host={new URL(siteUrl).host}
        pages={pages.map(({ page, row }) => ({
          page,
          label: PAGES[page].label,
          path: PAGES[page].path,
          values: toFormValues(SEO_FIELDS, row),
          title: row.title,
          description: row.description,
          noindex: row.noindex,
          updatedAt: row.updatedAt?.toISOString() ?? null,
          hasChanges: row.hasChanges ?? false,
          publishedAt: row.updatedAt ? row.publishedAt : true,
        }))}
      />
    </div>
  );
}
