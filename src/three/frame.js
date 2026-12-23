import { Color, Vector3 } from "three";

// Ce que les objets de la scène lisent à chaque image : la pose en cours, calculée par Director, et
// les valeurs communes à tous les shaders.
export const frame = {
  pose: null,
  // Position réelle du ballon, rebonds et flottement compris.
  ball: new Vector3(0, 1, 0),
  // 1 sur un écran étroit, où le texte est en bas.
  portrait: 0,
};

// Encre et papier : couleurs du texte et du fond de la page. Écrites telles quelles à l'écran, sans
// conversion, pour se fondre avec le reste de la page.
export const shared = {
  uTime: { value: 0 },
  uInk: { value: new Color(0, 0, 0) },
  uPaper: { value: new Color(1, 1, 1) },
  // 1 quand le fond est sombre.
  uDark: { value: 0 },
};

function readColor(css, target) {
  const channels = css.match(/[\d.]+/g);
  if (channels?.length >= 3) target.setRGB(channels[0] / 255, channels[1] / 255, channels[2] / 255);
}

// Reprend les couleurs réglées dans le dashboard, pour le thème affiché.
export function syncColors() {
  // Couleurs calculées du <body> : toujours au format rgb(), quelle que soit l'écriture du CSS.
  const { color, backgroundColor } = getComputedStyle(document.body);
  readColor(color, shared.uInk.value);
  readColor(backgroundColor, shared.uPaper.value);
  const { r, g, b } = shared.uPaper.value;
  shared.uDark.value = r + g + b < 1.5 ? 1 : 0;
}
