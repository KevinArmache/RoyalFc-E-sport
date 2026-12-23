// La manette, pièce par pièce. L'ordre et les places viennent du modèle (assets/3d/build_esport.py et
// pad_shape.py), écrit en millimètres. Aucun import de three : tout ici se teste.

import { axisAngle, clamp, multiply, smooth } from "../math";

export const PARTS = [
  "core", "front", "back", "gripLeft", "gripRight", "bumperLeft", "bumperRight", "triggerLeft", "triggerRight",
  "stickLeft", "stickRight", "ringLeft", "ringRight", "cross", "keyUp", "keyRight", "keyDown", "keyLeft",
  "start", "startRing", "pillLeft", "pillRight",
];

// Demi-largeur, en unités de la scène.
export const PAD_RADIUS = 1.345;

// Milieu de la manette dans le modèle : elle tourne autour de ce point.
export const CENTRE = [0, -9 / 64, -4 / 64];
const onPad = (x, y, z) => [x / 64 - CENTRE[0], y / 64 - CENTRE[1], z / 64 - CENTRE[2]];
// Hauteur de la face avant, légèrement bombée.
const face = (x, y) => 15.4 - 0.0011 * x * x - 0.0016 * (y - 12) ** 2;

const PLACES = {
  stickLeft: [-25.5, -9], stickRight: [25.5, -9], cross: [-47, 17.5], keyUp: [47, 29.1], keyRight: [58.6, 17.5],
  keyDown: [47, 5.9], keyLeft: [35.4, 17.5], start: [0, 20.5], pillLeft: [-20.5, 31], pillRight: [20.5, 31],
};
// Dessus de chaque commande, depuis le milieu de la manette.
export const SPOTS = Object.fromEntries(
  Object.entries(PLACES).map(([name, [x, y]]) => [name, onPad(x, y, face(x, y) + (name.startsWith("stick") ? 8 : 2))]),
);

// Vue éclatée : où part chaque pièce, l'axe et l'angle de son demi-tour, et son rang d'arrivée (0
// d'abord). Les couches s'alignent dans l'épaisseur, comme sur un plan de montage : le dos derrière,
// les touches devant. Le cœur reste au milieu.
const FAR = {
  core: [[0, 0, 0], [0, 1, 0], 0, 0],
  back: [[0, 0, -1.75], [0, 1, 0], 0.25, 0.05],
  gripLeft: [[-0.85, -0.55, -0.85], [0.3, 0.2, 1], 0.5, 0.16],
  gripRight: [[0.85, -0.55, -0.85], [0.3, -0.2, -1], 0.5, 0.2],
  triggerLeft: [[-0.25, 0.75, -1.5], [1, 0, 0.3], -1.1, 0.3],
  triggerRight: [[0.25, 0.75, -1.5], [1, 0, -0.3], -1.1, 0.34],
  bumperLeft: [[-0.3, 0.8, -0.35], [0, 0.4, 1], 0.5, 0.4],
  bumperRight: [[0.3, 0.8, -0.35], [0, -0.4, -1], 0.5, 0.44],
  front: [[0, 0, 1.15], [0, 1, 0], -0.12, 0.55],
  ringLeft: [[0, 0, 1.9], [1, 0.4, 0], 3.1, 0.68],
  ringRight: [[0, 0, 1.9], [1, -0.4, 0], 3.1, 0.7],
  startRing: [[0, 0, 2.05], [1, 0, 0], 3.1, 0.73],
  stickLeft: [[-0.08, -0.08, 2.75], [1, 0.5, 0], 0.7, 0.78],
  stickRight: [[0.08, -0.08, 2.75], [1, -0.5, 0], -0.7, 0.8],
  cross: [[-0.12, 0.05, 2.35], [0.3, 0.2, 1], 0.9, 0.85],
  pillLeft: [[-0.05, 0.2, 2.3], [0, 0, 1], 1.4, 0.87],
  pillRight: [[0.05, 0.2, 2.3], [0, 0, 1], -1.4, 0.88],
  keyUp: [[0.1, 0.14, 2.3], [1, 0, 0], 0.8, 0.9],
  keyRight: [[0.16, 0, 2.55], [0, 1, 0], 0.8, 0.92],
  keyDown: [[0.1, -0.14, 2.8], [1, 0, 0], -0.8, 0.94],
  keyLeft: [[0.04, 0, 3.05], [0, 1, 0], -0.8, 0.96],
  start: [[0, 0.02, 3.1], [1, 0, 0], 3.14, 1],
};

// Direction du souffle quand la manette vole en éclats, vers l'extérieur.
const OUT = {
  core: [0, 0, 0], back: [0, 0.2, -1.6], front: [0, 0.3, 1.2], gripLeft: [-1.5, -0.7, 0], gripRight: [1.5, -0.7, 0],
  bumperLeft: [-0.8, 1.3, 0], bumperRight: [0.8, 1.3, 0], triggerLeft: [-0.8, 1.1, -1], triggerRight: [0.8, 1.1, -1],
  stickLeft: [-0.6, -0.7, 1.4], stickRight: [0.6, -0.7, 1.4], ringLeft: [-0.8, -0.3, 1], ringRight: [0.8, -0.3, 1],
  cross: [-1.2, 0.5, 1], keyUp: [1, 1.2, 1], keyRight: [1.6, 0.4, 1.2], keyDown: [1, -0.4, 1.4], keyLeft: [0.3, 0.5, 1.5],
  start: [0, 0.8, 1.6], startRing: [0.2, 1.1, 1.2], pillLeft: [-0.4, 1.2, 1], pillRight: [0.4, 1.2, 1],
};

const STILL = [0, 0, 0, 1];
const KEY_TRAVEL = 0.042;
const PRESSABLE = new Set(["cross", "keyUp", "keyRight", "keyDown", "keyLeft", "start", "pillLeft", "pillRight"]);

// Élan de chaque pièce quand la manette vole en éclats : toujours le même, tiré de son rang.
const noise = (index, salt) => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};
const BLAST = PARTS.map((name, i) => {
  const out = OUT[name];
  return {
    x: out[0] + noise(i, 1) * 1.2,
    y: out[1] + noise(i, 2) * 0.8 + 0.4,
    z: out[2] * 0.8 + noise(i, 3) * 0.9 + 0.3,
    axis: [noise(i, 4), noise(i, 5), noise(i, 6) || 1],
    angle: 5 + 6 * Math.abs(noise(i, 7)),
  };
});

export const createParts = () => ({ move: new Float32Array(PARTS.length * 4), turn: new Float32Array(PARTS.length * 4) });

// Écrit la place, la lumière et la rotation de chaque pièce dans parts, lu tel quel par le shader.
//
//   explode   1 : vue éclatée, 0 : montée
//   burst     0 à 1 : la manette vole en éclats
//   pressed   { pièce: 0 à 1 } commandes enfoncées et allumées
//   sticks    [gauche, droite], chacun [x, y] de -1 à 1
//   drift     temps, pour que les pièces éclatées flottent
export function placeParts(parts, { explode = 0, burst = 0, pressed = {}, sticks = [[0, 0], [0, 0]], drift = 0 }) {
  for (let i = 0; i < PARTS.length; i += 1) {
    const name = PARTS[i];
    // Pour le cœur : part déjà consumée par l'explosion.
    const push = name === "core" ? Math.min(1, burst * 5) : (pressed[name] ?? 0);
    let [x, y, z] = [0, 0, PRESSABLE.has(name) ? -push * KEY_TRAVEL : 0];
    let q = STILL;

    if (name.startsWith("stick")) {
      const [lx, ly] = sticks[name === "stickLeft" ? 0 : 1];
      if (lx || ly) q = axisAngle(-ly, lx, 0, 0.36 * Math.hypot(lx, ly));
    }
    if (explode > 0) {
      const [away, axis, angle, rank] = FAR[name];
      // Les pièces arrivent l'une après l'autre, du cœur vers les touches.
      const far = smooth(clamp(explode * 1.75 - (1 - rank) * 0.75));
      const sway = Math.sin(drift * 0.6 + i * 1.7) * 0.05 * far;
      x += away[0] * far;
      y += away[1] * far + sway;
      z += away[2] * far;
      q = multiply(axisAngle(...axis, angle * far + sway), q);
    }
    if (burst > 0) {
      const { x: bx, y: by, z: bz, axis, angle } = BLAST[i];
      const reach = 1 - (1 - burst) ** 2.4;
      x += bx * reach * 2.4;
      y += by * reach * 2.2 - 1.6 * burst * burst;
      z += bz * reach * 2.4;
      q = multiply(axisAngle(...axis, angle * reach), q);
    }

    parts.move.set([x, y, z, push], i * 4);
    parts.turn.set(q, i * 4);
  }
}
