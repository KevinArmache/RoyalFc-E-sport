import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { ContentForm } from "@/components/admin/content-form";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { getCollection } from "@/cms/collections";
import { toFormValues } from "@/cms/fields";
import { loadFormContext } from "@/lib/admin-data";
import { getTimeZone } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";

export async function generateMetadata({ params }) {
  const collection = getCollection((await params).collection);
  return collection ? { title: `${collection.label} : modifier`, description: collection.intro } : {};
}

export default async function EditContentPage({ params }) {
  const session = await requireAdmin();
  const { collection: slug, id } = await params;
  const collection = getCollection(slug);
  if (!collection) notFound();

  const { model, label, fields } = collection;
  const { row, author, context } = await withAdmin(session, async (tx) => {
    const found = await tx[model].findUnique({ where: { id_version: { id, version: "DRAFT" } } });
    if (!found) return {};
    return {
      row: found,
      author: found.updatedById && (await tx.user.findUnique({ where: { id: found.updatedById }, select: { name: true } })),
      context: await loadFormContext(tx, [{ fields, row: found }]),
    };
  });
  if (!row) notFound();
  const timeZone = await getTimeZone();

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/${slug}${row.team === "ESPORT" ? "?team=ESPORT" : ""}`}>{label}</BackLink>
      <div className="flex flex-col gap-3">
        <PageHeader eyebrow={label} title={collection.title(row)} />
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusBadge row={row} />
          Modifié le {formatDateTime(row.updatedAt, timeZone)}
          {author && ` par ${author.name}`}
        </p>
      </div>
      <ContentForm
        key={row.id}
        slug={slug}
        id={row.id}
        values={toFormValues(fields, row, timeZone)}
        updatedAt={row.updatedAt.toISOString()}
        isExample={row.isExample}
        isOnline={Boolean(row.publishedAt)}
        hasChanges={row.hasChanges}
        context={context}
      />
    </div>
  );
}
