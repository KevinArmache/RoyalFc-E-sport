import { Suspense } from "react";
import { SmoothScroll } from "@/components/fx/smooth-scroll";
import { Crossing } from "@/components/site/crossing";
import { PreviewBanner } from "@/components/site/preview-banner";
import { StageLoader } from "@/components/site/stage-loader";
import { HeroStill } from "@/components/story/stills";
import { getPalettesCss } from "@/lib/content";

// Pages publiques : couleurs réglées dans le dashboard, scène 3D, passage d'une équipe à l'autre et
// bandeau d'aperçu. Ils vivent ici et non dans une page : Next garde ce cadre en place d'une page à
// l'autre.
export default async function SiteLayout({ children }) {
  const css = await getPalettesCss();

  return (
    <>
      {/* Couleurs vérifiées une à une (completeColors) : seuls des codes #rrggbb arrivent ici. */}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {children}
      <Suspense fallback={null}>
        <Crossing football={<CrossingStill team="football" />} esport={<CrossingStill team="esport" />} />
      </Suspense>
      <StageLoader />
      <SmoothScroll />
      <PreviewBanner />
    </>
  );
}

// Reste cachée, donc non téléchargée, jusqu'à ce qu'un visiteur s'approche d'un lien vers cette équipe.
const CrossingStill = ({ team }) => <HeroStill team={team} preload={false} className="stage:opacity-100" />;
