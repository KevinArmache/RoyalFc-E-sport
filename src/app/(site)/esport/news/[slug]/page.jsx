import { ArticlePage, articlePageMetadata, articleParams } from "@/components/team/pages/article-page";

export const generateStaticParams = () => articleParams("esport");

export const generateMetadata = ({ params }) => articlePageMetadata("esport", params);

export default function Page({ params }) {
  return <ArticlePage team="esport" params={params} />;
}
