import { reveal } from "@/components/fx/reveal";
import { EmptyState } from "@/components/site/empty-state";
import { NewsCard } from "@/components/team/news-card";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { cmsMetadata } from "@/lib/seo";
import { getNews } from "@/lib/team-content";
import { cn } from "@/lib/utils";

export const generateMetadata = () => cmsMetadata("football-news");

export default async function NewsPage() {
  const [articles, timeZone] = await Promise.all([getNews("FOOTBALL"), getTimeZone()]);

  return (
    <TeamPage team="football" page="football-news">
      {articles.length === 0 ? (
        <EmptyState mark="football" title="Les premières nouvelles arrivent">Les actualités de l&apos;équipe seront publiées ici.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {articles.map((article, index) => (
            <li key={article.id} {...reveal} className={cn(index === 0 && "sm:col-span-2 lg:row-span-2")}>
              <NewsCard article={article} team="football" timeZone={timeZone} large={index === 0} as="h2" />
            </li>
          ))}
        </ul>
      )}
      <NextPages pages={[{ href: "/football/gallery", label: "La galerie" }, { href: "/football/fixtures", label: "Les matchs" }]} />
    </TeamPage>
  );
}
