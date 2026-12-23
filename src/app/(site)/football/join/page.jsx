import { JoinPage } from "@/components/team/pages/join-page";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("football-join");

const NEXT = [{ href: "/football/squad", label: "L'effectif" }, { href: "/contact?team=football", label: "Nous écrire" }];

export default function Page({ searchParams }) {
  return <JoinPage team="football" next={NEXT} searchParams={searchParams} />;
}
