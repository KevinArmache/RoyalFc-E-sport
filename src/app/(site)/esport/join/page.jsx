import { JoinPage } from "@/components/team/pages/join-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport-join");

const NEXT = [{ href: "/esport/players", label: "Les joueurs" }, { href: "/contact?team=esport", label: "Nous écrire" }];

export default function Page({ searchParams }) {
  return <JoinPage team="esport" next={NEXT} searchParams={searchParams} />;
}
