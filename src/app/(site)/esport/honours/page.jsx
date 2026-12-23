import { HonoursPage } from "@/components/team/pages/honours-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport-honours");

const NEXT = [{ href: "/esport/streams", label: "Les streams" }, { href: "/esport/gallery", label: "La galerie" }];

export default function Page() {
  return <HonoursPage team="esport" next={NEXT} />;
}
