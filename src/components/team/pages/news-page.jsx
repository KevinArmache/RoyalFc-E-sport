import { EmptyState } from "@/components/site/empty-state";
import { NewsGrid } from "@/components/team/news-grid";
import { NextPages } from "@/components/team/next-pages";
import { TeamPage } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { getNews } from "@/lib/team-content";

// Actualités d'une équipe, la plus récente à la une. next : pages proposées ensuite.
export async function NewsPage({ team, next }) {
  const [articles, timeZone] = await Promise.all([getNews(team.toUpperCase()), getTimeZone()]);

  return (
    <TeamPage team={team} page={`${team}-news`}>
      {articles.length === 0 ? (
        <EmptyState mark={team} title="Les premières nouvelles arrivent">Les actualités de l&apos;équipe seront publiées ici.</EmptyState>
      ) : (
        <NewsGrid articles={articles} team={team} timeZone={timeZone} lead as="h2" />
      )}
      <NextPages pages={next} />
    </TeamPage>
  );
}
