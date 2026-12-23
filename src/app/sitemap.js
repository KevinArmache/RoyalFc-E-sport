import { PAGES } from "@/cms/pages";
import { publishedSeo } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import { publishedNews } from "@/lib/team-content";

// Une page cachée de Google dans le dashboard n'est pas annoncée non plus, ni un article d'exemple.
export default async function sitemap() {
  const [pages, news] = await Promise.all([
    Promise.all(Object.entries(PAGES).map(async ([key, page]) => ({ ...page, noindex: (await publishedSeo(key)).noindex }))),
    // Les articles de l'e-sport s'ajouteront avec leur page.
    publishedNews("FOOTBALL"),
  ]);

  return [
    ...pages
      .filter(({ noindex }) => !noindex)
      .map(({ path, group }) => ({
        url: path === "/" ? siteUrl : `${siteUrl}${path}`,
        changeFrequency: group === "football" ? "weekly" : group === "main" ? "daily" : "monthly",
        priority: group === "main" ? 1 : group === "football" ? 0.7 : 0.4,
      })),
    ...news
      .filter(({ isExample }) => !isExample)
      .map(({ slug, updatedAt }) => ({ url: `${siteUrl}/football/news/${slug}`, lastModified: updatedAt, priority: 0.6 })),
  ];
}
