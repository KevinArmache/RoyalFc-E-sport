import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { PreviewButton } from "@/components/admin/preview-button";
import { TabLinks } from "@/components/admin/tab-links";
import { toFormValues } from "@/cms/fields";
import { getPageDefinition, PAGE_GROUPS, PAGES, SECTION_TYPES } from "@/cms/pages";
import { loadFormContext } from "@/lib/admin-data";
import { loadSections } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { SectionsEditor } from "./sections-editor";

export const generateStaticParams = () => Object.keys(PAGES).map((page) => ({ page }));

export async function generateMetadata({ params }) {
  const page = getPageDefinition((await params).page);
  return page ? { title: `Page ${page.label}`, description: "Textes, ordre et visibilité des sections." } : {};
}

export default async function PageEditor({ params }) {
  const session = await requireAdmin();
  const { page } = await params;
  const definition = getPageDefinition(page);
  if (!definition) notFound();

  const { sections, context } = await withAdmin(session, async (tx) => {
    const rows = await loadSections(tx, "DRAFT", page);
    const entries = rows.map(({ type, content }) => ({ fields: SECTION_TYPES[type].fields, row: content }));
    return { sections: rows, context: await loadFormContext(tx, entries) };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Pages">
        {definition.fixed
          ? "Changez les textes de la page. Le reste vient des contenus du dashboard : joueurs, matchs, actualités..."
          : "Changez les textes, glissez une section pour la déplacer, masquez celles que vous ne voulez pas montrer."}
      </PageHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabLinks
          label="Groupe de pages"
          current={definition.group}
          items={Object.entries(PAGE_GROUPS).map(([group, label]) => ({
            href: `/admin/pages/${Object.keys(PAGES).find((key) => PAGES[key].group === group)}`, label, id: group,
          }))}
        />
        <PreviewButton path={definition.path}>Aperçu de la page</PreviewButton>
      </div>
      <TabLinks
        label="Page à modifier"
        variant="text"
        current={`/admin/pages/${page}`}
        items={Object.entries(PAGES)
          .filter(([, { group }]) => group === definition.group)
          .map(([key, { label }]) => ({ href: `/admin/pages/${key}`, label }))}
      />
      <SectionsEditor
        key={page}
        page={page}
        fixed={Boolean(definition.fixed)}
        context={context}
        sections={sections.map(({ id, type, visible, content, updatedAt, hasChanges, publishedAt }) => ({
          id,
          type,
          visible,
          title: content.title ?? content.footballWord,
          values: toFormValues(SECTION_TYPES[type].fields, content),
          updatedAt: updatedAt?.toISOString() ?? null,
          // Valeurs de départ, jamais modifiées : c'est ce qu'affiche le site.
          hasChanges: hasChanges ?? false,
          publishedAt: updatedAt ? publishedAt : true,
        }))}
      />
    </div>
  );
}
