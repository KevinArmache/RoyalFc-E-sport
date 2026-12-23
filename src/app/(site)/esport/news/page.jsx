import { NewsPage } from "@/components/team/pages/news-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport-news");

const NEXT = [{ href: "/esport/gallery", label: "La galerie" }, { href: "/esport/tournaments", label: "Les tournois" }];

export default function Page() {
  return <NewsPage team="esport" next={NEXT} />;
}
