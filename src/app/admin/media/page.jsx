import { PageHeader } from "@/components/admin/page-header";
import { formatSize, STORAGE_LIMIT } from "@/cms/media-rules";
import { canUpload } from "@/lib/admin-data";
import { mediaSelect } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { MediaLibrary } from "./media-library";

export const metadata = { title: "Médiathèque", description: "Les images et les vidéos du site." };

export default async function MediaPage() {
  const session = await requireAdmin();
  const medias = await withAdmin(session, (tx) =>
    tx.media.findMany({ orderBy: { createdAt: "desc" }, select: { ...mediaSelect, size: true, pathname: true } }),
  );
  const used = medias.reduce((total, { size }) => total + size, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Site" title="Médiathèque">
        Les images sont réduites et converties avant l&apos;envoi. Pour une vidéo longue, préférez un lien YouTube ou
        Twitch : ici, 50 Mo au maximum.
      </PageHeader>
      <div className="max-w-md">
        <p className="mb-2 flex justify-between gap-3 text-sm">
          <span className="text-muted-foreground">Espace utilisé</span>
          <span className="font-semibold">
            {used ? formatSize(used) : "0 Ko"} sur {formatSize(STORAGE_LIMIT)}
          </span>
        </p>
        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-strong">
          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (used / STORAGE_LIMIT) * 100)}%` }} />
        </div>
      </div>
      <MediaLibrary medias={medias} canUpload={canUpload} />
    </div>
  );
}
