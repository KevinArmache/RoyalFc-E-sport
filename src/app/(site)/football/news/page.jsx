import { NewsPage } from "@/components/team/pages/news-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("football-news");

const NEXT = [{ href: "/football/gallery", label: "La galerie" }, { href: "/football/fixtures", label: "Les matchs" }];

export default function Page() {
  return <NewsPage team="football" next={NEXT} />;
}
