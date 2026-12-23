import { HonoursPage } from "@/components/team/pages/honours-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("football-honours");

const NEXT = [{ href: "/football/gallery", label: "La galerie" }, { href: "/football/news", label: "Les actualités" }];

export default function Page() {
  return <HonoursPage team="football" next={NEXT} />;
}
