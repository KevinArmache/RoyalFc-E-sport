// Le duel du chapitre Compétition : les tirs échangés pendant la lecture, puis le coup final. Tout se
// déduit de l'avancement du défilement : on peut remonter le combat en remontant la page.

import { clamp, smooth } from "../math";

// [tireur, départ, arrivée, dégâts], en part de l'échange.
const SHOTS = [
  ["own", 0.05, 0.13, 0.2], ["rival", 0.17, 0.25, 0.26], ["own", 0.31, 0.39, 0.22], ["rival", 0.43, 0.51, 0.3],
  ["own", 0.57, 0.65, 0.18], ["rival", 0.69, 0.77, 0.24], ["own", 0.84, 0.92, 0.22],
];
const KEYS = ["keyDown", "keyRight", "keyUp", "keyLeft"];
const other = (side) => (side === "own" ? "rival" : "own");

// Avancement de l'échange (0 à 1) et du coup final (0 à 1) :
//   health   vie restante de chaque camp, ghost la même un peu en retard
//   shots    tirs en vol, [{ from, t }]
//   hurt     choc reçu, de 1 à 0
//   pressed  commandes enfoncées par le tireur
export function fightAt(fight, finish = 0) {
  const state = {
    health: { own: 1, rival: 1 }, ghost: { own: 1, rival: 1 }, hurt: { own: 0, rival: 0 },
    pressed: { own: {}, rival: {} }, shots: [],
  };
  SHOTS.forEach(([from, start, end, damage], index) => {
    const to = other(from);
    const key = KEYS[index % KEYS.length];
    const press = smooth(fight, start - 0.035, start) * (1 - smooth(fight, start + 0.01, start + 0.06));
    state.pressed[from][key] = Math.max(state.pressed[from][key] ?? 0, press);
    if (fight > start && fight < end) state.shots.push({ from, t: (fight - start) / (end - start) });
    state.health[to] -= damage * smooth(fight, end, end + 0.015);
    state.ghost[to] -= damage * smooth(fight, end + 0.03, end + 0.08);
    if (fight >= end) state.hurt[to] = Math.max(state.hurt[to], 1 - clamp((fight - end) / 0.07));
  });
  if (finish > 0) {
    state.health.rival *= 1 - smooth(finish, 0.95, 1);
    state.pressed.own = { ...state.pressed.own, ...Object.fromEntries(KEYS.map((key) => [key, smooth(finish, 0, 0.3)])) };
  }
  return state;
}
