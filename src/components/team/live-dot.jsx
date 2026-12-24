// Point qui clignote dans les badges « En direct » et « En cours ».
// content-visibility met l'animation en pause hors de l'écran : sans cela, toute la page recalcule
// ses styles à chaque image, même loin du badge.
export function LiveDot() {
  return (
    <span aria-hidden="true" className="block size-2 [content-visibility:auto]">
      <span className="block size-full animate-pulse rounded-full bg-current" />
    </span>
  );
}
