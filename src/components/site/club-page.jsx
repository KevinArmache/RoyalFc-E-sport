import { JsonLd } from "@/components/json-ld";
import { PageIntro } from "@/components/site/page-intro";
import { getPageDefinition } from "@/cms/pages";
import { getPageTexts } from "@/lib/content";
import { breadcrumbJsonLd } from "@/lib/seo";

// Cadre d'une page commune (sponsors, contact, confidentialité). page : clé de cms/pages.js.
export async function ClubPage({ page, children }) {
  const { intro } = await getPageTexts(page);
  const { label, path } = getPageDefinition(page);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ label: "Accueil", path: "" }, { label, path }])} />
      <PageIntro title={intro.title} text={intro.text} />
      <div className="mx-auto flex w-full max-w-wide flex-col gap-16 px-5 pb-20 sm:px-8 lg:gap-28 lg:px-10 lg:pb-32">{children}</div>
    </>
  );
}
