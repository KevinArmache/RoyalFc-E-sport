import { reveal } from "@/components/fx/reveal";
import { NewsCard } from "@/components/team/news-card";
import { gridColumns, gridSpan } from "@/lib/grid";
import { cn } from "@/lib/utils";

// Des actualités en grille. lead : la première est à la une.
export function NewsGrid({ articles, team, timeZone, lead = false, as }) {
  return (
    <ul className={cn("grid gap-4 sm:gap-5", gridColumns(articles.length, lead))}>
      {articles.map((article, index) => (
        <li key={article.id} {...reveal} className={cn("@container", gridSpan(index, articles.length, lead))}>
          <NewsCard article={article} team={team} timeZone={timeZone} large={lead && index === 0} as={as} />
        </li>
      ))}
    </ul>
  );
}
