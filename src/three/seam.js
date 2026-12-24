// La ligne qui partage l'écran entre les deux équipes : le football à gauche, l'e-sport à droite, ou
// l'un au-dessus de l'autre sur un écran étroit. Elle attend au milieu sur la page d'entrée, et balaie
// l'écran pour passer d'une section à l'autre. La page (--at, voir globals.css) et la scène 3D lisent la
// même ligne, à la même image. Aucun import de three ici, ce fichier fait partie du premier chargement.

import { clamp, lerp, ramp, smooth } from "./math";
import { story, touchStory } from "./story";

// Place de la ligne quand une équipe a tout l'écran.
export const SIDES = { football: 1, esport: -1 };
export const opposite = (team) => (team === "football" ? "esport" : "football");

export const seam = {
  // De -1 (tout l'écran à l'e-sport) à 1 (tout au football). 0 : moitié-moitié.
  at: 1,
  // Page d'entrée affichée.
  entrance: false,
  // Équipe vers laquelle on passe, si un passage est en cours.
  crossing: null,
  // Écran partagé, en pixels : sa taille, et le centre et le rayon de l'objet au milieu.
  view: { width: 0, visible: 0, portrait: false },
  anchor: null,
  // Trajet de chaque objet entre sa place dans la page (0) et le milieu de l'écran (1), et rotation.
  pull: { football: 0, esport: 0 },
  turn: { football: 0, esport: 0 },
  // Force avec laquelle les morceaux se détachent le long de la ligne.
  peel: 0,
  // Équipe que le visiteur s'apprête à rejoindre : sa scène 3D peut déjà se charger.
  next: null,
  // Scènes 3D prêtes à être dessinées.
  ready: { football: false, esport: false },
  // Blocs de la page aux couleurs de chaque équipe, pendant qu'elles se partagent l'écran.
  papers: { football: null, esport: null },
};

export const isShared = () => seam.entrance || seam.crossing !== null;
// Équipes que montre la page, séparées par une espace : les deux sur la page d'entrée.
export const castOf = () => (seam.entrance ? "football esport" : (story.team ?? ""));

// --- Géométrie -----------------------------------------------------------------------------------

// Pente de la ligne, en part de l'écran. Mêmes valeurs dans globals.css.
const TILT = { wide: 0.06, tall: 0.08 };

// Distance en pixels d'un point de la page à la ligne : a * x + b * y + c, négative côté football.
export function seamPlane(at, { width, visible, portrait }) {
  const tilt = portrait ? TILT.tall : TILT.wide;
  const middle = 0.5 + at * (0.5 + tilt);
  const [a, b] = portrait ? [2 * tilt * visible, width] : [visible, 2 * tilt * width];
  const [x, y] = portrait ? [width / 2, middle * visible] : [middle * width, visible / 2];
  const length = Math.hypot(a, b);
  return [a / length, b / length, -(a * x + b * y) / length];
}

// --- Mouvement -----------------------------------------------------------------------------------

// Durées, en millisecondes. lead : l'objet rejoint le milieu avant la ligne. patience : attente d'une
// place pour l'objet dans la nouvelle page, avant de le laisser partir.
const TIMES = { lead: 260, sweep: 900, enter: 620, land: 950, patience: 400 };
// La ligne ralentit au milieu, sur l'objet qui se transforme.
const glide = (t) => t + Math.sin(2 * Math.PI * t) * 0.09;
const swing = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
// Rotation des deux objets pendant le passage.
const TURN = 1.15;

const followers = new Set();
const hand = { aim: 0, held: false };
let run = null;
let clock = 0;
let loop = 0;
let visited = false;

const now = () => document.timeline?.currentTime ?? performance.now();

// Avance d'une image. Appelée par la page et par la scène 3D : la première des deux calcule, l'autre
// trouve le travail fait. Le bord de la page et celui de la scène ne se séparent donc jamais.
export function tickSeam() {
  const time = now();
  if (time === clock || !isShared()) return;
  const dt = clamp((time - clock) / 1000, 0, 0.05);
  clock = time;
  if (run) advance(time);
  else wait(dt);
  for (const element of followers) element.style.setProperty("--at", seam.at.toFixed(4));
}

// Page d'entrée : la ligne suit le visiteur, les objets rejoignent le milieu. Sans lui, elle ne bouge
// pas : redessiner la page à chaque image coûterait plus que la scène 3D.
function wait(dt) {
  seam.at += (hand.aim - seam.at) * (1 - Math.exp(-dt * (hand.held ? 22 : 5.5)));
  for (const team of Object.keys(SIDES)) seam.pull[team] += (1 - seam.pull[team]) * (1 - Math.exp(-dt * 6));
  seam.peel += (1 - seam.peel) * (1 - Math.exp(-dt * 2.5));
}

// Passage d'une équipe à l'autre : la ligne balaie l'écran, la page change, l'objet prend sa place.
function advance(time) {
  const { team, from, lead, length } = run;
  const away = opposite(team);
  const side = SIDES[team];
  const elapsed = time - run.since;

  if (run.phase === "sweep") {
    const done = ramp(elapsed, lead, lead + length);
    seam.at = lerp(from, side, run.ease(done));
    if (!seam.entrance) {
      seam.pull[away] = swing(ramp(elapsed, 0, lead + length * 0.32));
      seam.peel = smooth(elapsed, 0, lead);
      const turned = smooth(elapsed, 0, lead + length) * TURN;
      seam.turn[away] = side * turned;
      seam.turn[team] = side * (turned - TURN) * 1.15;
    }
    if (done === 1) {
      Object.assign(run, { phase: "wait", since: time });
      // Déjà affichée si un retour arrière y a mené pendant le balayage.
      if (!run.landed) run.push();
    }
  } else if (run.phase === "wait") {
    // La nouvelle page peut donner une place à l'objet un peu après son arrivée.
    const placed = story.team === team && story.chapters.length > 0;
    if (run.landed && (placed || time - run.landed > TIMES.patience)) Object.assign(run, { phase: "land", since: time });
  } else {
    const done = ramp(elapsed, 0, TIMES.land);
    seam.pull[team] = 1 - swing(done);
    // Un tour complet sur lui-même, dans le sens de la ligne.
    seam.turn[team] = -SIDES[team] * 2 * Math.PI * swing(done);
    seam.peel = Math.min(seam.peel, 1 - smooth(elapsed, 0, 240));
    if (done === 1) finish();
  }
}

function finish() {
  const { end } = run;
  run = null;
  rest();
  end();
}

// Plus rien à partager : une seule équipe à l'écran, son objet à sa place dans la page.
function rest() {
  Object.assign(seam, { crossing: null, pull: { football: 0, esport: 0 }, turn: { football: 0, esport: 0 }, peel: 0 });
  Object.assign(hand, { aim: 0, held: false });
  touchStory();
}

// Sans scène 3D, personne d'autre n'appelle tickSeam.
function wake() {
  loop ||= requestAnimationFrame(() => {
    loop = 0;
    tickSeam();
    if (isShared()) wake();
  });
}

// --- Commandes -----------------------------------------------------------------------------------

// Relit la taille de l'écran partagé. root : la page d'entrée, ou ce qui balaie l'écran. Une page que
// Next vient de cacher n'a plus de taille : la dernière reste bonne.
export function measureSeam(root) {
  const { left, top, width } = root.querySelector("[data-seam-anchor]").getBoundingClientRect();
  if (width === 0) return;
  seam.anchor = { x: left + width / 2, y: top + width / 2, r: width / 2.24 };
  seam.view = { width: root.offsetWidth, visible: root.offsetHeight, portrait: !window.matchMedia("(min-aspect-ratio: 11/10)").matches };
}

// Ce qui dépend de la ligne dans un bloc (data-side, data-seam) reçoit sa place dans --at, à chaque
// image.
export function followSeam(root) {
  const elements = root.querySelectorAll("[data-side], [data-seam]");
  for (const element of elements) {
    followers.add(element);
    element.style.setProperty("--at", seam.at.toFixed(4));
  }
  return () => {
    for (const element of elements) {
      followers.delete(element);
      element.style.removeProperty("--at");
    }
  };
}

// La page d'entrée s'affiche. Au retour d'une section, la ligne part du bord de l'écran et revient au
// milieu.
export function openEntrance() {
  seam.entrance = true;
  if (!visited) Object.assign(seam, { at: 0, pull: { football: 1, esport: 1 } });
  else seam.pull[seam.at > 0 ? "esport" : "football"] = 1;
  touchStory();
  wake();
}

export function closeEntrance() {
  seam.entrance = false;
  if (!run) rest();
}

// aim : où le visiteur attire la ligne. held : il la tient sous son doigt.
export function leanSeam(aim, held = false) {
  Object.assign(hand, { aim, held });
}

// push : change de page, une fois l'écran couvert. end : l'objet est arrivé à sa place.
export function crossTo(team, { push, end }) {
  const { entrance } = seam;
  if (!entrance) {
    seam.at = -SIDES[team];
    seam.pull = { ...seam.pull, [team]: 1 };
  }
  seam.crossing = team;
  run = {
    team, push, end, phase: "sweep", since: now(), from: seam.at, landed: 0,
    ...(entrance ? { lead: 0, length: TIMES.enter, ease: smooth } : { lead: TIMES.lead, length: TIMES.sweep, ease: glide }),
  };
  touchStory();
  wake();
}

// Une page vient de s'afficher, aux couleurs de cette équipe. Rien pour la page d'entrée.
export function landOn(team) {
  if (team) visited = true;
  if (run && run.team === team) {
    run.landed = now();
    return;
  }
  if (team) seam.at = SIDES[team];
  // Une autre page que prévu, après un retour arrière : on abandonne.
  if (run) finish();
}
