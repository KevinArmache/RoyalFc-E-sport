import { JsonLd } from "@/components/json-ld";
import { esportSheets } from "@/components/story/sheets/esport";
import { Story } from "@/components/story/story";
import { cmsMetadata, teamJsonLd } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport");

export default async function EsportPage() {
  return (
    <>
      <JsonLd data={await teamJsonLd("esport")} />
      <Story team="esport" sheets={esportSheets} />
    </>
  );
}
