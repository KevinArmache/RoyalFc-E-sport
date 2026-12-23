import { EmptyState } from "@/components/site/empty-state";
import { GalleryGrid } from "@/components/team/gallery-grid";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { getGallery } from "@/lib/team-content";

// Photos et vidéos d'une équipe. next : pages proposées ensuite.
export async function GalleryPage({ team, next }) {
  const [gallery, timeZone] = await Promise.all([getGallery(team.toUpperCase()), getTimeZone()]);
  const items = gallery.map(({ id, media, caption, takenAt, isExample }) => ({
    id, media, caption, isExample, date: takenAt && formatDate(takenAt, timeZone),
  }));

  return (
    <TeamPage team={team} page={`${team}-gallery`}>
      {items.length === 0 ? (
        <EmptyState mark={team} title="Les photos arrivent">Les images de l&apos;équipe seront publiées ici.</EmptyState>
      ) : (
        <GalleryGrid team={team} items={items} />
      )}
      <NextPages pages={next} />
    </TeamPage>
  );
}
