import { ArticlePage, articlePageMetadata, articleParams } from "@/components/team/pages/article-page";

export const generateStaticParams = () => articleParams("football");

export const generateMetadata = ({ params }) => articlePageMetadata("football", params);

export default function Page({ params }) {
  return <ArticlePage team="football" params={params} />;
}
