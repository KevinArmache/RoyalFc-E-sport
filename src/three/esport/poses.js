// Mise en scène de l'e-sport : pour chaque type de chapitre, la caméra, la manette et le décor selon
// l'avancement du défilement. Comme pour le football, la pose dépend du type et non du rang.
//
// Unité : 1 pour 64 mm, la manette mesure 2,7 de large. Son milieu est à l'origine, sa face regarde +z.
//
// enter : arrivée du chapitre, u : lecture des textes, v : action qui suit, leave : départ.

import { anchorOf, createPoses, distanceFor, fit, pick } from "../framing";
import { axisAngle, bump, easeIn, easeOut, lerp, multiply, ramp, smooth } from "../math";
import { PAD_RADIUS, SPOTS } from "./pad";

// Place de la couronne une fois posée, depuis le milieu de la manette.
export const CROWN_SEAT = 0.845;

const REST = {
  // Caméra : point visé, distance, angles, ouverture (degrés) et place du point visé à l'écran.
  tx: 0, ty: 0, tz: 0, dist: 8, yaw: 0, pitch: 0.05, roll: 0, fov: 28, px: 0.5, py: 0.5,
  // Manette : position, taille, rotation, pièces écartées (1) ou montées (0), lumière. start : la
  // couronne, bouton du milieu.
  bx: 0, by: 0, bz: 0, size: 1, q: [0, 0, 0, 1], explode: 0, light: 1, start: 0,
  // Vie propre : flottement, attention au pointeur, touches qui s'allument seules.
  float: 0, follow: 0, idle: 0,
  // Adversaire : présence, position, rotation, éclats.
  rival: 0, rx: 0, ry: 0, rz: 0, rq: [0, 0, 0, 1], burst: 0,
  // Duel : échange de tirs, charge et coup final, barres de vie.
  fight: 0, charge: 0, finish: 0, bars: 0,
  // Entraînement : piste, mot peint, temps de la partition.
  track: 0, word: 0, beat: 0,
  // Décor : halo, rayons, circuits et leur tracé, sol.
  halo: 0, rays: 0, circuit: 0, trace: 1, floor: 0,
  // Couronne et effets.
  crown: 0, crownY: 0, crownTurn: 0, confetti: 0, shock: 0, streaks: 0, flash: 0, portal: 0,
};

// De trois quarts, face visible, un peu penchée : prête à être prise en main.
const FACE = multiply(axisAngle(0, 0, 1, 0.12), multiply(axisAngle(0, 1, 0, -0.52), axisAngle(1, 0, 0, 0.26)));

// --- Ouverture : la manette tient dans le cadre prévu par la page --------------------------------

// shift : tournée, elle penche d'un côté. Ce décalage la remet au milieu de son cadre.
function hero(_, view, shift = 0.135) {
  const fov = 26;
  const anchor = anchorOf(view);
  return {
    fov,
    // Même taille dans le cadre sur tous les écrans, comme l'image fixe que la 3D remplace.
    dist: distanceFor(view, fov, anchor.r * 1.07, PAD_RADIUS),
    px: (anchor.x - shift * anchor.r) / view.width,
    py: (anchor.y + 0.1 * anchor.r) / view.visible,
    q: FACE,
    float: 1,
    follow: 1,
    idle: 1,
    halo: 1,
    circuit: 1,
  };
}

// Haut des sous-pages : la même manette, avec la couronne sur la tête au palmarès.
const page = (phase, view) => hero(phase, view);

const UPRIGHT = multiply(axisAngle(0, 1, 0, -0.3), axisAngle(1, 0, 0, 0.1));

function crowned(phase, view) {
  const pose = hero(phase, view, 0.06);
  return {
    ...pose,
    // Le cadre contient aussi la couronne : l'ensemble est plus haut que la manette seule.
    dist: pose.dist * 1.13,
    ty: 0.4,
    pitch: 0.12,
    q: UPRIGHT,
    crown: 1,
    crownY: CROWN_SEAT,
    follow: 0.6,
  };
}

// --- Origines : la manette se monte pièce par pièce autour de son cœur ----------------------------

const POWER = 0.5;

function origins({ enter, u, v }, view) {
  const gathered = 0.1 * enter + 0.6 * u + 0.3 * smooth(v, 0, POWER);
  const turn = 1 - smooth(gathered);
  return {
    fov: 30,
    // Démontée, elle s'étale sur trois fois sa taille : d'où une largeur limitée.
    dist: lerp(fit(view, 30, 0.4, 0.54, PAD_RADIUS, 0.23), fit(view, 30, 0.62, 0.78, PAD_RADIUS), smooth(gathered, 0.15, 1)),
    // Vue de côté, les couches s'étalent ; la caméra revient de face à mesure qu'elles se referment.
    px: pick(view, lerp(0.3, 0.308, turn), lerp(0.5, 0.56, turn)),
    py: pick(view, 0.5, 0.34),
    yaw: 1.3 * turn - 0.1 * smooth(v, POWER, 1),
    pitch: 0.05 + 0.24 * turn,
    q: multiply(axisAngle(0, 1, 0, 0.35), axisAngle(1, 0, 0, 0.2)),
    explode: 1 - gathered,
    // Éteinte tant qu'elle est en pièces, sauf son cœur ; le courant passe à la dernière touche.
    light: lerp(0.16, 1, smooth(v, POWER - 0.03, POWER + 0.08)),
    size: 1 + 0.06 * bump(v, POWER - 0.04, POWER + 0.16),
    shock: ramp(v, POWER, 0.95),
    halo: 0.55 * turn + 0.2 + 0.8 * smooth(v, POWER, POWER + 0.2) * (1 - turn),
    circuit: smooth(v, POWER - 0.02, POWER + 0.02),
    trace: easeOut(ramp(v, POWER, 1)),
    float: 0.6,
    follow: 0.8,
  };
}

// --- Entraînement : les notes tombent sur les touches --------------------------------------------

// Posée devant la piste, face vers le joueur.
const LYING = axisAngle(1, 0, 0, -0.98);
const BEATS = 30;

function training({ enter, u, v, leave }, view) {
  const progress = 0.08 * enter + 0.52 * u + 0.32 * v + 0.08 * leave;
  const fov = pick(view, 38, 46);
  return {
    fov,
    dist: fit(view, fov, lerp(0.56, 0.7, smooth(u * 0.5 + v * 0.5)), lerp(0.78, 0.9, v), PAD_RADIUS),
    tz: -0.35,
    px: pick(view, lerp(0.7, 0.6, smooth(v)), 0.5),
    py: pick(view, 0.68, 0.45),
    yaw: lerp(0.6, 0.16, smooth(enter)) - 0.32 * smooth(u) - 0.12 * smooth(v),
    pitch: lerp(0.75, 0.46, smooth(enter)) - 0.08 * smooth(u) + 0.05 * v,
    q: LYING,
    track: smooth(enter, 0.1, 0.9),
    word: 1,
    beat: progress * BEATS,
    floor: 1,
    streaks: 0.35 * smooth(leave),
  };
}

// --- Compétition : le duel, puis le coup final ---------------------------------------------------

const OWN = { x: -1.62, y: -0.12, z: 0.95 };
const RIVAL = { x: 1.62, y: 0.22, z: -1.05 };
const OWN_TURN = multiply(axisAngle(0, 1, 0, 0.98), multiply(axisAngle(0, 0, 1, 0.08), axisAngle(1, 0, 0, 0.16)));
const RIVAL_TURN = multiply(axisAngle(0, 1, 0, -0.92), multiply(axisAngle(0, 0, 1, -0.08), axisAngle(1, 0, 0, 0.16)));
const HIT = 0.36;

function competition({ enter, u, v }, view) {
  const aim = smooth(v, 0, 0.26);
  const chase = smooth(v, 0.2, 0.5);
  const burst = ramp(v, HIT, 0.96);
  const fov = lerp(32, pick(view, 38, 46), aim);
  const wide = fit(view, 32, lerp(0.82, 0.88, u), 0.94, 2.8, lerp(0.5, 0.54, u));
  const close = fit(view, fov, 0.98, 1.12, 2.2);
  return {
    fov,
    dist: Math.exp(lerp(Math.log(wide), Math.log(close), aim)) * (1 - 0.18 * smooth(v, HIT, 0.8)),
    tx: lerp(0, RIVAL.x * 0.86, chase),
    ty: lerp(0.08, RIVAL.y, chase),
    tz: lerp(0, RIVAL.z * 0.86, chase),
    px: lerp(pick(view, 0.29, 0.5), 0.5, aim),
    py: lerp(pick(view, 0.52, 0.35), 0.5, aim),
    // Sur un écran étroit, on passe franchement derrière notre manette : les deux restent en vue.
    yaw: lerp(lerp(0.3, -0.16, smooth(enter * 0.25 + u * 0.75)), pick(view, -0.62, -0.98), aim) + 0.4 * chase,
    pitch: lerp(lerp(0.3, 0.1, smooth(u)), 0.07, aim),
    roll: -0.05 * bump(v, 0.1, 0.6),
    // Arrivées des deux côtés de l'écran, elles prennent leur place.
    bx: OWN.x - 1.6 * (1 - smooth(enter, 0.3, 1)),
    by: OWN.y,
    bz: OWN.z + 0.35 * bump(v, 0, 0.36),
    q: OWN_TURN,
    rival: smooth(enter, 0.1, 0.7),
    rx: RIVAL.x + 1.6 * (1 - smooth(enter, 0.3, 1)),
    ry: RIVAL.y,
    rz: RIVAL.z,
    rq: RIVAL_TURN,
    fight: u,
    bars: smooth(u, 0, 0.05) * (1 - smooth(v, 0.01, 0.13)),
    charge: smooth(v, 0.02, 0.22) * (1 - smooth(v, HIT, 0.5)),
    finish: ramp(v, 0.22, HIT),
    burst: burst > 0 ? 1 - (1 - burst) ** 1.6 : 0,
    shock: ramp(v, HIT, 0.72),
    streaks: bump(v, 0.2, 0.62),
    flash: easeIn(ramp(v, 0.72, 0.94)),
    floor: 1,
    float: 0.7,
    follow: 0.25,
  };
}

// --- Palmarès : la couronne se pose --------------------------------------------------------------

const LANDING = 0.34;

function honours({ enter, u, v }, view) {
  const drop = 0.25 * enter + 0.75 * u;
  const landing = easeIn(ramp(v, 0, LANDING));
  const landed = v >= LANDING;
  const thud = bump(v, LANDING, LANDING + 0.16);
  return {
    fov: 28,
    dist: fit(view, 28, lerp(0.6, 0.68, u), lerp(0.66, 0.74, u), PAD_RADIUS),
    ty: 0.42,
    by: -0.1 * thud,
    px: pick(view, 0.7, 0.5),
    py: pick(view, 0.52, 0.36),
    yaw: lerp(-0.42, 0.24, smooth(u * 0.7 + v * 0.3)),
    pitch: lerp(-0.04, 0.12, smooth(u)),
    q: multiply(axisAngle(0, 1, 0, lerp(-0.7, 0.1, smooth(u * 0.75 + v * 0.25))), axisAngle(1, 0, 0, 0.08 + 0.12 * thud)),
    crown: smooth(enter, 0.2, 0.8),
    crownY: (landed ? CROWN_SEAT : lerp(lerp(5.4, 2.2, smooth(drop)), CROWN_SEAT, landing)) - 0.1 * thud,
    crownTurn: lerp(-3.9, 0, smooth(drop * 0.8 + 0.2 * ramp(v, 0, LANDING))),
    light: lerp(0.45, 1, smooth(v, LANDING - 0.02, LANDING + 0.06)),
    halo: lerp(0.4, 1, smooth(v, LANDING, LANDING + 0.1)),
    rays: smooth(v, LANDING, LANDING + 0.2),
    shock: ramp(v, LANDING, LANDING + 0.42),
    confetti: ramp(v, LANDING, 1),
    float: 0.5,
    follow: 0.7,
  };
}

// --- Rejoindre : la caméra plonge dans la couronne -----------------------------------------------

const PORTAL = 0.52;

function join({ enter, u, v }, view) {
  const dive = smooth(v, 0.08, 0.82);
  const [sx, sy, sz] = SPOTS.start;
  const fov = 34;
  const far = fit(view, fov, lerp(0.56, 0.68, u), lerp(0.7, 0.82, u), PAD_RADIUS);
  return {
    fov,
    dist: Math.exp(lerp(Math.log(far), Math.log(0.4), dive)),
    // La face est d'abord un peu tournée, puis bien droite : on tombe pile sur la couronne.
    q: multiply(axisAngle(0, 1, 0, 0.5 * (1 - smooth(u * 0.8 + v)) + 0.25 * (1 - enter)), axisAngle(1, 0, 0, 0.12 * (1 - dive))),
    tx: sx * dive,
    ty: sy * dive,
    tz: sz * dive,
    px: lerp(pick(view, 0.7, 0.5), 0.5, smooth(v, 0, 0.5)),
    py: lerp(pick(view, 0.52, 0.36), 0.5, smooth(v, 0, 0.5)),
    yaw: lerp(0.24, 0, smooth(u * 0.6 + v)),
    pitch: lerp(0.1, 0, dive),
    start: 0.35 + 0.65 * bump(v, 0.02, 0.4),
    halo: 1 - smooth(v, 0.2, 0.6),
    circuit: 1 - smooth(v, 0.1, 0.5),
    streaks: 0.7 * bump(v, 0.25, 0.85),
    portal: easeIn(ramp(v, PORTAL, 0.94)),
    float: 0.7 * (1 - smooth(v, 0, 0.15)),
    follow: 0.8 * (1 - smooth(v, 0, 0.15)),
  };
}

export const { hasPose, poseAt, mixPose } = createPoses({
  rest: REST,
  poses: { hero, page, crowned, origins, training, competition, honours, join },
  scenery: new Set(["rival", "bars", "track", "word", "floor", "halo", "rays", "circuit", "crown"]),
});
