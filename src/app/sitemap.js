import { PAGES } from "@/cms/pages";
import { publishedSeo } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import { publishedNews } from "@/lib/team-content";
import { TEAMS } from "@/lib/teams";

// Fréquence et importance des pages de chaque groupe.
const HINTS = {
  main: { changeFrequency: "daily", priority: 1 },
  football: { changeFrequency: "weekly", priority: 0.7 },
  esport: { changeFrequency: "weekly", priority: 0.7 },
  club: { changeFrequency: "monthly", priority: 0.4 },
};

// Une page cachée de Google dans le dashboard n'est pas annoncée non plus, ni un article d'exemple.
export default async function sitemap() {
  const [pages, news] = await Promise.all([
    Promise.all(Object.entries(PAGES).map(async ([key, page]) => ({ ...page, noindex: (await publishedSeo(key)).noindex }))),
    Promise.all(Object.values(TEAMS).map(async ({ id, href }) => (await publishedNews(id.toUpperCase())).map((article) => ({ ...article, href })))),
  ]);

  return [
    ...pages
      .filter(({ noindex }) => !noindex)
      .map(({ path, group }) => ({ url: path === "/" ? siteUrl : `${siteUrl}${path}`, ...HINTS[group] })),
    ...news
      .flat()
      .filter(({ isExample }) => !isExample)
      .map(({ href, slug, updatedAt }) => ({ url: `${siteUrl}${href}/news/${slug}`, lastModified: updatedAt, priority: 0.6 })),
  ];
}
