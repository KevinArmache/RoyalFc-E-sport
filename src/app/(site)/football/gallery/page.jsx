import { GalleryPage } from "@/components/team/pages/gallery-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("football-gallery");

const NEXT = [{ href: "/football/news", label: "Les actualités" }, { href: "/football/join", label: "Rejoindre l'équipe" }];

export default function Page() {
  return <GalleryPage team="football" next={NEXT} />;
}
