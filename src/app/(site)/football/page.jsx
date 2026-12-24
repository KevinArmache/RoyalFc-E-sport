import { JsonLd } from "@/components/json-ld";
import { footballSheets } from "@/components/story/sheets/football";
import { Story } from "@/components/story/story";
import { cmsMetadata, teamJsonLd } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("football");

export default async function FootballPage() {
  return (
    <>
      <JsonLd data={await teamJsonLd("football")} />
      <Story team="football" sheets={footballSheets} />
    </>
  );
}
