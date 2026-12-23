import { EmptyState } from "@/components/site/empty-state";
import { GalleryGrid } from "@/components/team/gallery-grid";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { cmsMetadata } from "@/lib/seo";
import { getGallery } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-gallery");

export default async function GalleryPage() {
  const [gallery, timeZone] = await Promise.all([getGallery("FOOTBALL"), getTimeZone()]);
  const items = gallery.map(({ id, media, caption, takenAt, isExample }) => ({
    id, media, caption, isExample, date: takenAt && formatDate(takenAt, timeZone),
  }));

  return (
    <TeamPage team="football" page="football-gallery">
      {items.length === 0 ? (
        <EmptyState mark="football" title="Les photos arrivent">Les images de l&apos;équipe seront publiées ici.</EmptyState>
      ) : (
        <GalleryGrid items={items} />
      )}
      <NextPages pages={[{ href: "/football/news", label: "Les actualités" }, { href: "/football/join", label: "Rejoindre l'équipe" }]} />
    </TeamPage>
  );
}
