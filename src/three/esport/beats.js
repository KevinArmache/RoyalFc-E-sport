// L'entraînement est un jeu de rythme : des notes avancent sur la piste et tombent sur les commandes de
// la manette, une par temps. La partition se répète sans fin.

import { bump, clamp, lerp, smooth } from "../math";

// Écart entre deux temps sur la piste, demi-largeur de la piste et place de ses quatre couloirs.
export const TRACK = { step: 2.5, half: 1.42, lanes: [-1.06, -0.36, 0.36, 1.06], y: -0.46, hit: -1.25 };

// Couloir et commande de chaque note. null : un silence.
const SCORE = [
  [0, "cross"], [3, "keyDown"], [1, "stickLeft"], [3, "keyRight"], [2, "stickRight"], null, [0, "cross"], [3, "keyUp"],
  [3, "keyLeft"], [1, "stickLeft"], [0, "cross"], [3, "keyDown"], [2, "stickRight"], [3, "keyRight"], null, [3, "keyUp"],
];
export const noteAt = (index) => SCORE[((index % SCORE.length) + SCORE.length) % SCORE.length];

// Part de temps pendant laquelle la note quitte la piste et saute.
const HOP = 0.55;

// Où en est la note numéro index au temps beat : sur la piste, puis en l'air le temps de sauter sur sa
// commande. target : place de la commande dans la scène. null quand elle n'est pas en vue.
export function notePlace(index, beat, target, ahead) {
  const left = index - beat;
  if (left < 0 || left > ahead) return null;
  const note = noteAt(index);
  if (!note) return null;
  const x = TRACK.lanes[note[0]];
  const z = TRACK.hit - (left - HOP) * TRACK.step;
  if (left > HOP) return { x, y: TRACK.y + 0.16, z, near: 1 - (left - HOP) / (ahead - HOP) };
  const t = 1 - left / HOP;
  return {
    x: lerp(x, target[0], smooth(t)),
    y: lerp(TRACK.y + 0.16, target[1], t) + 0.62 * bump(t, 0, 1),
    z: lerp(TRACK.hit, target[2], t),
    near: 1,
  };
}
// Commandes frappées au temps beat : { pièce: 0 à 1 }, et lumière de chaque couloir.
export function hitsAt(beat) {
  const pressed = {};
  const lanes = [0, 0, 0, 0];
  for (let index = Math.floor(beat); index > beat - 2; index -= 1) {
    const note = noteAt(index);
    const since = beat - index;
    if (!note || since < 0) continue;
    const force = Math.exp(-since * 4.2) * clamp(since * 30);
    pressed[note[1]] = Math.max(pressed[note[1]] ?? 0, force);
    lanes[note[0]] = Math.max(lanes[note[0]], force);
  }
  return { pressed, lanes };
}
