import { JsonLd } from "@/components/json-ld";
import { PageSections } from "@/components/site/page-sections";
import { cmsMetadata, teamJsonLd } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("esport");

export default async function EsportPage() {
  return (
    <>
      <JsonLd data={await teamJsonLd("esport")} />
      <PageSections team="esport" />
    </>
  );
}
