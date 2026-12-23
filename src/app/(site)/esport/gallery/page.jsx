import { GalleryPage } from "@/components/team/pages/gallery-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport-gallery");

const NEXT = [{ href: "/esport/news", label: "Les actualités" }, { href: "/esport/join", label: "Rejoindre l'équipe" }];

export default function Page() {
  return <GalleryPage team="esport" next={NEXT} />;
}
