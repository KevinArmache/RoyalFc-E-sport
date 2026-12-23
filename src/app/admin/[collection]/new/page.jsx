import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { ContentForm } from "@/components/admin/content-form";
import { PageHeader } from "@/components/admin/page-header";
import { COLLECTIONS, getCollection } from "@/cms/collections";
import { initialValues } from "@/cms/fields";
import { loadFormContext } from "@/lib/admin-data";
import { getTimeZone } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { utcToZoned } from "@/lib/time-zone";

export const generateStaticParams = () => COLLECTIONS.map(({ slug }) => ({ collection: slug }));

export async function generateMetadata({ params }) {
  const collection = getCollection((await params).collection);
  return collection ? { title: collection.addLabel, description: collection.intro } : {};
}

export default async function NewContentPage({ params, searchParams }) {
  const session = await requireAdmin();
  const collection = getCollection((await params).collection);
  if (!collection) notFound();

  const { slug, label, addLabel, fields } = collection;
  const context = await withAdmin(session, (tx) => loadFormContext(tx, [{ fields }]));
  const values = initialValues(fields);
  if (collection.team && (await searchParams).team === "ESPORT") values.team = "ESPORT";
  if ("displayDate" in values) values.displayDate = utcToZoned(new Date(), await getTimeZone());

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/${slug}`}>{label}</BackLink>
      <PageHeader eyebrow={label} title={addLabel} />
      <ContentForm slug={slug} id={null} values={values} updatedAt={null} context={context} />
    </div>
  );
}
