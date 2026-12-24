import { Color, PerspectiveCamera, Vector3, Vector4 } from "three";
import { seam } from "./seam";

// Ce que les objets de la scène lisent à chaque image. Chaque équipe a sa pose, sa caméra et ses
// couleurs : les deux peuvent partager l'écran, sur la page d'entrée et d'une section à l'autre.

export const TEAMS = ["football", "esport"];
const perTeam = (create) => Object.fromEntries(TEAMS.map((team) => [team, create()]));

export const frames = perTeam(() => ({
  // Pose en cours, calculée par Director. Vide quand l'équipe n'est pas à l'écran.
  pose: null,
  camera: new PerspectiveCamera(),
  // Position réelle du ballon ou de la manette, rebonds et flottement compris.
  ball: new Vector3(0, 1, 0),
  // Centre des effets plein écran (onde de choc, traits de vitesse).
  focus: new Vector3(0, 1, 0),
  // Rayon à l'écran de l'objet au centre des effets, en part de la hauteur.
  radius: 0.1,
  // 1 sur un écran étroit, où le texte est en bas.
  portrait: 0,
  // Ligne de partage vue par les shaders : x, y et z donnent la distance d'un point de l'écran à la
  // ligne, en rayons de l'objet, négative du côté de l'équipe. w : force de l'effet, 0 sans partage.
  cut: { value: new Vector4() },
}));

// Pose en cours si cette équipe est à l'écran, sinon rien : ses objets restent cachés.
export const poseOf = (team) => frames[team].pose;

export const uTime = { value: 0 };

// Encre, papier et accent : couleurs du texte, du fond et des boutons de la page. Écrites telles
// quelles à l'écran, sans conversion, pour se fondre avec le reste de la page.
export const paints = perTeam(() => ({
  uInk: { value: new Color(0, 0, 0) },
  uPaper: { value: new Color(1, 1, 1) },
  uAccent: { value: new Color(1, 0.79, 0.24) },
  // 1 quand le fond est sombre.
  uDark: { value: 0 },
}));

// Les couleurs du site sont toujours des codes hexadécimaux, que le CSS compressé peut raccourcir.
function readColor(styles, name, target) {
  const code = styles.getPropertyValue(name).trim().slice(1);
  const digits = code.length === 3 ? [...code].map((digit) => digit + digit).join("") : code;
  if (/^[\da-f]{6}$/i.test(digits)) target.setRGB(...[0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16) / 255));
}

// Reprend les couleurs réglées dans le dashboard : celles de la page pour l'équipe affichée, et pour
// l'autre celles du bloc à ses couleurs (components/site/crossing.jsx).
export function syncColors() {
  const root = document.documentElement;
  for (const team of TEAMS) {
    const source = seam.papers[team] ?? (root.dataset.section === team ? root : null);
    if (!source) continue;
    const styles = getComputedStyle(source);
    const { uInk, uPaper, uAccent, uDark } = paints[team];
    readColor(styles, "--foreground", uInk.value);
    readColor(styles, "--background", uPaper.value);
    readColor(styles, "--primary", uAccent.value);
    const { r, g, b } = uPaper.value;
    uDark.value = r + g + b < 1.5 ? 1 : 0;
  }
}
