import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { JsonLd } from "@/components/json-ld";
import { RichText } from "@/components/rich-text";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { NewsCard } from "@/components/team/news-card";
import { PagePart } from "@/components/team/team-page";
import { getTimeZone } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { articleJsonLd, articleMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { getArticle, getNews, publishedNews } from "@/lib/team-content";
import { TEAMS } from "@/lib/teams";

// Next demande au moins une adresse à préparer, même sans article en ligne.
export async function articleParams(team) {
  const articles = await publishedNews(team.toUpperCase());
  return articles.length > 0 ? articles.map(({ slug }) => ({ slug })) : [{ slug: "_" }];
}

const load = async (team, params) => getArticle(team.toUpperCase(), (await params).slug);

export async function articlePageMetadata(team, params) {
  const article = await load(team, params);
  return article ? articleMetadata(team, article) : { title: "Page introuvable" };
}

// Une actualité. params : la promesse reçue par la page, attendue dans le cadre déjà affiché.
export function ArticlePage({ team, params }) {
  return (
    <div className="mx-auto w-full max-w-wide px-5 pt-8 pb-20 sm:px-8 lg:px-10 lg:pt-16 lg:pb-32">
      <Link href={`/${team}/news`} className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeftIcon aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
        Toutes les actualités
      </Link>
      <Suspense fallback={<ArticleSkeleton />}>
        <Article team={team} params={params} />
      </Suspense>
    </div>
  );
}

// Au clic, ce cadre s'affiche tout de suite, puis l'article le remplace.
function ArticleSkeleton() {
  return (
    <div role="status" className="mt-5 flex flex-col gap-5">
      <span className="sr-only">Chargement de l&apos;article</span>
      <div aria-hidden="true" className="fx-skeleton h-5 w-40 rounded-full" />
      <div aria-hidden="true" className="fx-skeleton h-[clamp(4.5rem,14vw,12rem)] max-w-5xl rounded-md" />
      <div aria-hidden="true" className="fx-skeleton mt-6 aspect-video max-h-[80svh] w-full rounded-lg" />
    </div>
  );
}

async function Article({ team, params }) {
  const article = await load(team, params);
  if (!article) notFound();

  const [timeZone, news] = await Promise.all([getTimeZone(), getNews(team.toUpperCase())]);
  const { href, label } = TEAMS[team];
  const { title, excerpt, cover, body, displayDate, isExample, slug } = article;
  const others = news.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <article {...exampleProps(article)}>
      <JsonLd
        data={breadcrumbJsonLd([
          { label, path: href },
          { label: "Actualités", path: `${href}/news` },
          { label: title, path: `${href}/news/${slug}` },
        ])}
      />
      <JsonLd data={await articleJsonLd(team, article)} />

      <header className="mt-5 flex max-w-5xl flex-col items-start gap-5">
        <p className="flex flex-wrap items-center gap-3 text-sm font-semibold text-muted-foreground">
          <time dateTime={displayDate.toISOString()}>{formatDate(displayDate, timeZone)}</time>
          <ExampleBadge show={isExample} />
        </p>
        <h1 className="text-[clamp(2.25rem,min(7.4vw,14svh),6.5rem)] leading-[0.95] font-extrabold tracking-tighter text-balance break-words">{title}</h1>
        {excerpt && <p className="max-w-3xl text-lg leading-snug font-semibold text-pretty sm:text-2xl">{excerpt}</p>}
      </header>

      {cover && (
        <CmsImage
          media={cover}
          preload
          sizes="(min-width: 1920px) 1840px, 100vw"
          className="mt-10 max-h-[80svh] w-full rounded-lg object-cover lg:mt-14"
        />
      )}
      <RichText document={body} className="mx-auto mt-10 lg:mt-16" />

      {others.length > 0 && (
        <div className="mt-20 lg:mt-32">
          <PagePart id="more-news" title="À lire aussi">
            <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {others.map((item) => (
                <li key={item.id} {...reveal}>
                  <NewsCard article={item} team={team} timeZone={timeZone} as="h3" />
                </li>
              ))}
            </ul>
          </PagePart>
        </div>
      )}
    </article>
  );
}
