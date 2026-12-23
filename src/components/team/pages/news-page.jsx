import { reveal } from "@/components/fx/reveal";
import { EmptyState } from "@/components/site/empty-state";
import { NewsCard } from "@/components/team/news-card";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { getNews } from "@/lib/team-content";
import { cn } from "@/lib/utils";

// Actualités d'une équipe, la plus récente à la une. next : pages proposées ensuite.
export async function NewsPage({ team, next }) {
  const [articles, timeZone] = await Promise.all([getNews(team.toUpperCase()), getTimeZone()]);

  return (
    <TeamPage team={team} page={`${team}-news`}>
      {articles.length === 0 ? (
        <EmptyState mark={team} title="Les premières nouvelles arrivent">Les actualités de l&apos;équipe seront publiées ici.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {articles.map((article, index) => (
            <li key={article.id} {...reveal} className={cn(index === 0 && "sm:col-span-2 lg:row-span-2")}>
              <NewsCard article={article} team={team} timeZone={timeZone} large={index === 0} as="h2" />
            </li>
          ))}
        </ul>
      )}
      <NextPages pages={next} />
    </TeamPage>
  );
}
