import { SmoothScroll } from "@/components/fx/smooth-scroll";
import { PreviewBanner } from "@/components/site/preview-banner";
import { StageLoader } from "@/components/site/stage-loader";
import { getPalettesCss } from "@/lib/content";

// Pages publiques : couleurs réglées dans le dashboard, scène 3D et bandeau d'aperçu. La scène vit
// ici et non dans une page : Next garde ce cadre en place d'une page à l'autre.
export default async function SiteLayout({ children }) {
  const css = await getPalettesCss();

  return (
    <>
      {/* Couleurs vérifiées une à une (completeColors) : seuls des codes #rrggbb arrivent ici. */}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      {children}
      <StageLoader />
      <SmoothScroll />
      <PreviewBanner />
    </>
  );
}
