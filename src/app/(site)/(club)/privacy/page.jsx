import { RichText } from "@/components/rich-text";
import { ClubPage } from "@/components/site/club-page";
import { getPageTexts } from "@/lib/content";
import { cmsMetadata } from "@/lib/seo";

export const generateMetadata = () => cmsMetadata("privacy");

export default async function PrivacyPage() {
  const { article } = await getPageTexts("privacy");
  return (
    <ClubPage page="privacy">
      <RichText document={article.body} />
    </ClubPage>
  );
}
