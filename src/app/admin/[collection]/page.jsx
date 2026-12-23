import { notFound } from "next/navigation";
import { ContentList } from "@/components/admin/content-list";
import { PageHeader } from "@/components/admin/page-header";
import { COLLECTIONS, getCollection } from "@/cms/collections";
import { getTimeZone, mediaSelect } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";

export const generateStaticParams = () => COLLECTIONS.map(({ slug }) => ({ collection: slug }));

export async function generateMetadata({ params }) {
  const collection = getCollection((await params).collection);
  return collection ? { title: collection.label, description: collection.intro } : {};
}

export default async function CollectionPage({ params, searchParams }) {
  const session = await requireAdmin();
  const collection = getCollection((await params).collection);
  if (!collection) notFound();

  const { slug, model, label, addLabel, intro, team, sortable, image, include, omit } = collection;
  const rows = await withAdmin(session, (tx) =>
    tx[model].findMany({
      where: { version: "DRAFT" },
      orderBy: sortable ? [{ position: "asc" }, { createdAt: "asc" }] : collection.orderBy,
      include: { ...include, ...(image && { [image]: { select: mediaSelect } }) },
      omit,
    }),
  );

  const timeZone = await getTimeZone();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Contenus" title={label}>
        {intro}
      </PageHeader>
      <ContentList
        slug={slug}
        label={label}
        addLabel={addLabel}
        byTeam={Boolean(team)}
        sortable={Boolean(sortable)}
        withImage={Boolean(image)}
        initialTeam={(await searchParams).team === "ESPORT" ? "ESPORT" : "FOOTBALL"}
        items={rows.map((row) => ({
          id: row.id,
          title: collection.title(row),
          detail: collection.detail(row, timeZone) || null,
          image: image ? row[image] : null,
          team: row.team ?? null,
          hasChanges: row.hasChanges,
          publishedAt: row.publishedAt,
          isExample: row.isExample,
        }))}
      />
    </div>
  );
}
