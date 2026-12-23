// Mise en scène du football : pour chaque type de chapitre, la caméra, le ballon et le décor selon
// l'avancement du défilement. La pose dépend du type et non du rang : déplacer un chapitre dans le
// dashboard garde une scène juste.
//
// Unité : le rayon du ballon vaut 1. Le sol est à y = 0. Le point de penalty est à l'origine, la
// ligne de but à z = -36 et le terrain mesure 223 sur 344.
//
// enter : arrivée du chapitre, u : lecture des textes, v : action qui suit, leave : départ.

import {
  axisAngle, bump, easeIn, easeOut, lerp, multiply, ramp, rollingPath, slerp, smooth,
} from "../math";

export const PITCH = { width: 223, length: 344, goalLine: -36, centre: 136 };
export const LANE = { spacing: 7.4, swing: 2.7, cones: 9, word: -84 };

// Hauteur de la couronne une fois posée, depuis le centre du ballon.
export const CROWN_SEAT = 0.785;

const REST = {
  // Caméra : point visé, distance, angles, ouverture (degrés) et place du point visé à l'écran.
  tx: 0, ty: 1, tz: 0, dist: 8, yaw: 0, pitch: 0.06, roll: 0, fov: 30, px: 0.5, py: 0.5,
  // Ballon : position, taille, écrasement, panneaux dispersés (1) ou assemblés (0), rotation.
  bx: 0, by: 1, bz: 0, size: 1, squash: 0, explode: 0, q: [0, 0, 0, 1],
  // Vie propre : flottement et attention au pointeur.
  float: 0, follow: 0,
  // Sol et entraînement.
  shadow: 0, dots: 0, lane: 0, word: 0, cones: 0,
  // Terrain : tracé des lignes, joueurs, avancement des passes, but, filet.
  field: 0, draw: 0, spot: 0, team: 0, pass: 0, trace: 0, goal: 0, bulge: 0,
  // Couronne et effets.
  crown: 0, crownY: 0, crownTurn: 0, confetti: 0, shock: 0, streaks: 0, flash: 0,
};

// La couronne imprimée regarde le spectateur, légèrement de trois quarts.
const FACE = multiply(axisAngle(0, 1, 0, -0.42), axisAngle(1, 0, 0, 0.1));

// Valeur en paysage, valeur en portrait.
const pick = (view, landscape, portrait) => lerp(landscape, portrait, view.portrait);

// Distance à laquelle un objet de rayon `radius` occupe `pixels` de rayon à l'écran.
const distanceFor = (view, fov, pixels, radius = 1) =>
  Math.hypot(view.height / 2 / Math.tan((fov * Math.PI) / 360) / pixels, 1) * radius;

// Même chose avec le diamètre du ballon en part de la hauteur (paysage) ou de la largeur (portrait).
const fit = (view, fov, landscape, portrait) =>
  distanceFor(view, fov, pick(view, (landscape * view.visible) / 2, (portrait * view.width) / 2));

// --- Ouverture : le ballon tient dans le cadre prévu par la page ---------------------------------

function hero(_, view) {
  const fov = 26;
  const anchor = view.anchor ?? { x: view.width * 0.5, y: view.visible * 0.4, r: Math.min(view.width, view.visible) * 0.3 };
  return {
    fov,
    dist: distanceFor(view, fov, anchor.r),
    px: anchor.x / view.width,
    py: anchor.y / view.visible,
    pitch: 0.05,
    q: FACE,
    float: 1,
    follow: 1,
  };
}

// Haut des sous-pages : le même ballon, avec la couronne sur la tête au palmarès.
const page = hero;

function crowned(phase, view) {
  const pose = hero(phase, view);
  return {
    ...pose,
    // Le cadre contient aussi la couronne : l'ensemble est plus haut que le ballon seul.
    dist: pose.dist * 1.42,
    ty: 1.42,
    pitch: 0.12,
    crown: 1,
    crownY: CROWN_SEAT,
    follow: 0.7,
  };
}

// --- Origines : les 32 panneaux se rassemblent ---------------------------------------------------

function origins({ enter, u, v }, view) {
  const gathered = 0.12 * enter + 0.58 * u + 0.3 * smooth(v, 0, 0.5);
  const turn = 1 - smooth(gathered);
  return {
    fov: 32,
    dist: lerp(fit(view, 32, 0.4, 0.5), fit(view, 32, 0.58, 0.66), smooth(gathered, 0.2, 1)),
    px: pick(view, 0.7, 0.5),
    py: pick(view, 0.52, 0.34),
    yaw: 0.75 * turn - 0.12 * smooth(v, 0.5, 1),
    pitch: 0.06 + 0.3 * turn,
    q: multiply(axisAngle(0, 1, 0, -2.2 * turn), FACE),
    explode: 1 - gathered,
    size: 1 + 0.07 * bump(v, 0.46, 0.66),
    shock: ramp(v, 0.5, 0.95),
    float: 0.7,
    follow: 0.8,
  };
}

// --- Entraînement : slalom au ras du sol ---------------------------------------------------------

const LANE_LENGTH = 96;
const slalom = rollingPath(
  (s) => {
    const z = -s * LANE_LENGTH;
    // Départ dans l'axe, puis un cône sur deux de chaque côté.
    return [LANE.swing * Math.sin((Math.PI * z) / LANE.spacing) * ramp(s, 0, 0.06), z];
  },
  { steps: 480, start: FACE },
);

function training({ enter, u, v, leave }, view) {
  const s = 0.07 * enter + 0.62 * u + 0.2 * v + 0.11 * easeIn(leave);
  const ball = slalom(s);
  const fov = pick(view, 40, 50);
  return {
    fov,
    dist: fit(view, fov, lerp(0.3, 0.36, v), lerp(0.36, 0.42, v)),
    tx: ball.x * 0.55,
    ty: 1.1,
    tz: ball.z - 1.5,
    px: pick(view, lerp(0.32, 0.42, smooth(v)), 0.5),
    py: pick(view, 0.62, 0.42),
    // Caméra dans l'axe pendant la lecture : les plots ne passent pas sous le texte.
    yaw: lerp(0.55, -0.1, smooth(enter)) + 0.5 * smooth(v, 0.05, 1),
    pitch: lerp(0.3, 0.13, smooth(u)),
    roll: -0.018 * ball.x,
    bx: ball.x,
    bz: ball.z,
    q: ball.q,
    shadow: 1,
    dots: 1,
    lane: 1,
    word: 1,
    cones: smooth(enter),
    streaks: 0.35 * smooth(leave),
  };
}

// --- Compétition : vue du dessus, passes, puis la frappe -----------------------------------------

// Du gardien au point de penalty.
export const PASSES = [[0, 286], [-44, 236], [16, 176], [78, 108], [62, 34], [0, 0]];

// Joueurs : départ, arrivée, puis moment de la course (part des passes). Chaque joueur du club est
// à sa place quand le ballon lui arrive.
export const CLUB = [
  [0, 290, 0, 280], [-84, 226, -84, 190], [-44, 240, -46, 214, 0.3, 1], [34, 238, 34, 208], [82, 222, 84, 176],
  [-58, 168, -46, 104], [16, 180, 18, 138, 0.5, 1], [66, 160, 52, 100], [-70, 96, -60, 22], [78, 112, 62, 38, 0.62, 0.78],
  [4, 66, 0, 9, 0.6, 0.98],
];
export const RIVALS = [
  [0, -16, 0, -18], [-62, 44, -52, 24], [-22, 26, -20, 10], [24, 40, 24, 16], [72, 58, 46, 26], [-46, 112, -32, 66],
  [4, 126, 10, 74], [46, 118, 50, 68], [-26, 190, -14, 140], [40, 196, 42, 150], [-6, 226, 0, 176],
];
const LEGS = PASSES.length - 1;

// Le ballon ralentit à chaque joueur, puis repart.
function passPoint(s) {
  const at = s * LEGS;
  const i = Math.min(LEGS - 1, Math.floor(at));
  const t = smooth(at - i);
  const [ax, az] = PASSES[i];
  const [bx, bz] = PASSES[i + 1];
  return [lerp(ax, bx, t), lerp(az, bz, t)];
}

const BOARD_BALL = 6;
const build = rollingPath(passPoint, { radius: BOARD_BALL, steps: 400 });
const SHOT = { from: [0, 1, 0], bend: [7, 6.5, -20], to: [-7.2, 5.9, -39.6] };

function competition({ enter, u, v }, view) {
  const pass = smooth(u, 0.12, 0.98);
  const passes = build(pass);
  const dive = smooth(v, 0, 0.4);
  const flight = ramp(v, 0.52, 0.7);
  const fall = easeIn(ramp(v, 0.72, 0.95));
  const fov = lerp(30, pick(view, 38, 50), dive);
  const size = lerp(BOARD_BALL, 1, dive);

  // Trajectoire de la frappe : une courbe vers la lucarne, puis la chute dans le filet.
  const k = 1 - (1 - flight) ** 1.6;
  const curve = (i) => (1 - k) ** 2 * SHOT.from[i] + 2 * k * (1 - k) * SHOT.bend[i] + k * k * SHOT.to[i];
  const kicked = flight > 0;

  // Le terrain entier tient dans la partie libre de l'écran.
  const room = pick(view, 0.84 * view.visible, 0.54 * view.visible);
  const unitsPerPixel = Math.max(PITCH.length / room, PITCH.width / (pick(view, 0.36, 0.88) * view.width));
  const board = ((view.height / 2) * unitsPerPixel) / Math.tan(Math.PI / 12);
  const ground = fit(view, fov, 0.2, 0.21);

  return {
    fov,
    dist: Math.exp(lerp(Math.log(board * lerp(1.12, 0.84, smooth(enter * 0.3 + u * 0.7))), Math.log(ground), dive)) * (1 - 0.12 * flight),
    tx: lerp(0, -1.4 * flight, dive),
    ty: lerp(0, 1.4 + 2.2 * flight, dive),
    tz: lerp(lerp(PITCH.centre, 104, u) * (1 - dive), -5 - 11 * flight, dive),
    yaw: lerp(lerp(0, -0.38, smooth(u, 0.1, 1)), pick(view, 0.2, 0.07), dive),
    pitch: lerp(lerp(1.5, 0.98, smooth(u, 0.1, 1)), pick(view, 0.13, 0.17), dive),
    px: lerp(pick(view, 0.745, 0.5), 0.5, dive),
    py: lerp(pick(view, 0.52, 0.33), pick(view, 0.62, 0.52), dive),
    bx: kicked ? curve(0) : passes.x,
    by: kicked ? lerp(curve(1), 1, fall) : size,
    bz: kicked ? curve(2) + 1.2 * fall : passes.z,
    size,
    q: multiply(axisAngle(-1, 0.25, 0.1, 17 * flight + 2 * fall), slerp(passes.q, FACE, dive)),
    squash: 0.16 * bump(v, 0.46, 0.54) + 0.1 * bump(v, 0.69, 0.76),
    shadow: 1,
    dots: smooth(dive, 0.7, 1) * 0.8,
    field: 1,
    spot: 1 - smooth(dive, 0.3, 0.9),
    draw: 0.45 * enter + 0.55 * ramp(u, 0, 0.45),
    team: smooth(u, 0.02, 0.3) * (1 - smooth(dive, 0, 0.35)),
    pass,
    trace: 1 - smooth(dive, 0.05, 0.4),
    goal: 1,
    bulge: easeOut(ramp(v, 0.68, 0.75)) * (1 - 0.45 * smooth(v, 0.76, 0.95)),
    streaks: bump(v, 0.5, 0.82),
    flash: easeIn(ramp(v, 0.72, 0.94)),
  };
}

// --- Palmarès : la couronne se pose --------------------------------------------------------------

const LANDING = 0.34;

function honours({ enter, u, v }, view) {
  const drop = 0.25 * enter + 0.75 * u;
  const landing = easeIn(ramp(v, 0, LANDING));
  const landed = v >= LANDING;
  return {
    fov: 28,
    dist: fit(view, 28, lerp(0.4, 0.46, u), lerp(0.46, 0.5, u)),
    ty: 1.75,
    px: pick(view, 0.7, 0.5),
    py: pick(view, 0.52, 0.37),
    yaw: lerp(-0.5, 0.28, smooth(u * 0.7 + v * 0.3)),
    pitch: lerp(0.02, 0.16, smooth(u)),
    q: multiply(axisAngle(0, 1, 0, lerp(-1.4, 0.3, smooth(u * 0.75 + v * 0.25))), FACE),
    squash: 0.15 * bump(v, LANDING, LANDING + 0.14),
    crown: smooth(enter, 0.2, 0.8),
    crownY: landed ? CROWN_SEAT : lerp(lerp(6.2, 2.3, smooth(drop)), CROWN_SEAT, landing),
    crownTurn: lerp(-3.4, 0, smooth(drop * 0.8 + 0.2 * ramp(v, 0, LANDING))),
    shock: ramp(v, LANDING, LANDING + 0.42),
    confetti: ramp(v, LANDING, 1),
    float: 0.55,
    follow: 0.8,
  };
}

// --- Rejoindre : le ballon s'arrête aux pieds du visiteur ----------------------------------------

const ARRIVAL = 64;

function join({ enter, u }, view) {
  const travelled = easeOut(ramp(u, 0, 0.78));
  const z = -ARRIVAL * (1 - travelled) * lerp(1.15, 1, enter);
  return {
    fov: 42,
    dist: fit(view, 42, 0.42, 0.54),
    ty: 0.9,
    tz: -0.4,
    px: pick(view, 0.7, 0.5),
    py: pick(view, 0.64, 0.4),
    yaw: 0.16 * (1 - travelled),
    pitch: lerp(0.34, 0.6, smooth(u)),
    bx: 3.4 * Math.sin((z / ARRIVAL) * 2.2) * (1 - travelled),
    bz: z,
    q: multiply(axisAngle(1, 0, 0, z), multiply(axisAngle(1, 0, 0, -0.5), FACE)),
    shadow: 1,
    dots: 1,
    follow: 0.5 * smooth(u, 0.8, 1),
  };
}

const POSES = { hero, page, crowned, origins, training, competition, honours, join };
export const hasPose = (type) => Object.hasOwn(POSES, type);

export const poseAt = (type, phase, view) => ({ ...REST, ...POSES[type](phase, view) });

// Décors propres à un chapitre : dans un fondu, celui qu'on quitte s'efface d'abord, celui qui arrive
// n'apparaît qu'à la fin. Entre les deux, il ne reste que le ballon.
const SCENERY = new Set(["shadow", "dots", "lane", "word", "cones", "field", "team", "goal", "crown"]);

// Entre deux poses. La distance varie en proportion : un plongeon garde une vitesse régulière.
export function mixPose(a, b, t) {
  const result = {};
  for (const key of Object.keys(a)) {
    if (key === "q") result.q = slerp(a.q, b.q, t);
    else if (SCENERY.has(key)) result[key] = Math.max(Math.min(a[key], b[key]), a[key] * (1 - smooth(t, 0, 0.35)), b[key] * smooth(t, 0.6, 1));
    else if (key === "dist") result.dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), t));
    else result[key] = lerp(a[key], b[key], t);
  }
  return result;
}
