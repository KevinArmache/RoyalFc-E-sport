import { Color, Vector3 } from "three";

// Ce que les objets de la scène lisent à chaque image : la pose en cours, calculée par Director, et
// les valeurs communes à tous les shaders.
export const frame = {
  team: null,
  pose: null,
  // Position réelle du ballon ou de la manette, rebonds et flottement compris.
  ball: new Vector3(0, 1, 0),
  // Centre des effets plein écran (onde de choc, traits de vitesse).
  focus: new Vector3(0, 1, 0),
  // Rayon à l'écran de l'objet au centre des effets, en part de la hauteur.
  radius: 0.1,
  // 1 sur un écran étroit, où le texte est en bas.
  portrait: 0,
};

// Pose en cours si cette équipe est à l'écran, sinon rien : les objets de l'autre restent cachés.
export const poseOf = (team) => (frame.team === team ? frame.pose : null);

// Encre, papier et accent : couleurs du texte, du fond et des boutons de la page. Écrites telles
// quelles à l'écran, sans conversion, pour se fondre avec le reste de la page.
export const shared = {
  uTime: { value: 0 },
  uInk: { value: new Color(0, 0, 0) },
  uPaper: { value: new Color(1, 1, 1) },
  uAccent: { value: new Color(1, 0.79, 0.24) },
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
  const styles = getComputedStyle(document.body);
  const { color, backgroundColor } = styles;
  readColor(color, shared.uInk.value);
  readColor(backgroundColor, shared.uPaper.value);
  // Les couleurs du site sont toujours des codes #rrggbb.
  const [red, green, blue] = (styles.getPropertyValue("--primary").match(/[\da-f]{2}/gi) ?? []).map((part) => parseInt(part, 16) / 255);
  if (blue !== undefined) shared.uAccent.value.setRGB(red, green, blue);
  const { r, g, b } = shared.uPaper.value;
  shared.uDark.value = r + g + b < 1.5 ? 1 : 0;
}
