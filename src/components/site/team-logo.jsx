import { StaticImage } from "@/components/static-image";
import { getSettings } from "@/lib/content";
import { TEAMS } from "@/lib/teams";
import { cn } from "@/lib/utils";

// Logos remplacés dans les réglages du dashboard, sinon ceux livrés avec le site.
function pickLogo(media, original) {
  if (!media) return original;
  return {
    src: media.url,
    width: media.width ?? original.width,
    height: media.height ?? original.height,
    unoptimized: media.mimeType === "image/svg+xml",
  };
}

// Logo complet, dans la version qui convient au thème. Contraste élevé du système : chaque version garde
// le fond pour lequel elle est dessinée. Pas de préchargement : la version
// masquée serait téléchargée pour rien. Décoratif par défaut, le nom est écrit à côté.
export async function TeamLogo({ team, alt = "", className }) {
  const settings = await getSettings();
  const { logo } = TEAMS[team];
  const custom =
    team === "football"
      ? { light: settings.footballLogo, dark: settings.footballLogoDark }
      : { light: settings.esportLogoLight, dark: settings.esportLogo };
  const light = pickLogo(custom.light, logo.light);
  const dark = pickLogo(custom.dark, logo.dark);

  return (
    <>
      <StaticImage {...light} alt={alt} fetchPriority="high" className={cn(className, "forced-colors:bg-white forced-colors:forced-color-adjust-none dark:hidden")} />
      <StaticImage {...dark} alt={alt} fetchPriority="high" className={cn(className, "hidden forced-colors:bg-black forced-colors:forced-color-adjust-none dark:block")} />
    </>
  );
}
