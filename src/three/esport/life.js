// Vie propre de la manette, par-dessus la pose : flottement, regard vers le pointeur, touches qui
// s'allument seules, vibration quand on appuie, élan quand on la fait tourner. Une vraie manette
// branchée à l'ordinateur anime celle de l'écran.

import { Vector3 } from "three";
import { frames } from "../frame";
import { axisAngle, clamp, multiply, slerp, smooth } from "../math";
import { hitsAt } from "./beats";
import { fightAt } from "./fight";
import { createParts, placeParts, SPOTS } from "./pad";

const createPad = () => ({ position: new Vector3(), q: [0, 0, 0, 1], size: 1, light: 1, core: 1, joined: 1, parts: createParts() });

// Ce que dessinent les objets de la scène (pads.jsx, decor.jsx).
export const live = {
  own: createPad(),
  rival: createPad(),
  // Vague de lumière partie de la couronne, le bouton du milieu, de 0 à 1.
  surge: 1,
  lanes: [0, 0, 0, 0],
  beat: 0,
  fight: fightAt(0),
};

const TAPS = ["keyDown", "cross", "keyRight", "keyUp", "keyLeft"];
// Boutons d'une manette standard, dans l'ordre du navigateur.
const BUTTONS = {
  0: "keyDown", 1: "keyRight", 2: "keyLeft", 3: "keyUp", 8: "pillLeft", 9: "pillRight", 12: "cross", 13: "cross", 14: "cross", 15: "cross", 16: "start",
};

const spot = new Vector3();
// Point de la manette, dans la scène.
export function worldSpot(name, target = spot) {
  const { q, position, size } = live.own;
  const [x, y, z] = SPOTS[name];
  const [qx, qy, qz, qw] = q;
  const [cx, cy, cz] = [qy * z - qz * y + qw * x, qz * x - qx * z + qw * y, qx * y - qy * x + qw * z];
  return target.set(
    position.x + size * (x + 2 * (qy * cz - qz * cy)),
    position.y + size * (y + 2 * (qz * cx - qx * cz)),
    position.z + size * (z + 2 * (qx * cy - qy * cx)),
  );
}

export function createLife() {
  const state = { spin: 0, spinSpeed: 0, rumble: 0, tap: 0, held: {}, sticks: [[0, 0], [0, 0]], pressed: {} };

  function press(name) {
    state.held[name] = 1;
    state.rumble = Math.min(1.4, state.rumble + 0.9);
    live.surge = 0;
  }

  function poke({ gesture, dx }, type) {
    if (gesture === "spin") {
      state.spinSpeed = clamp(state.spinSpeed + dx * 0.04, -14, 14);
      return;
    }
    press(type === "join" ? "start" : TAPS[state.tap % TAPS.length]);
    state.tap += 1;
  }

  // La manette du visiteur : true si une commande est touchée.
  function readGamepad(target) {
    const device = navigator.getGamepads?.().find((item) => item?.connected);
    if (!device) return false;
    const [lx = 0, ly = 0, rx = 0, ry = 0] = device.axes;
    target.sticks = [[lx, -ly], [rx, -ry]].map(([x, y]) => (Math.hypot(x, y) > 0.12 ? [x, y] : [0, 0]));
    let used = target.sticks.some(([x, y]) => x || y);
    device.buttons.forEach(({ pressed }, index) => {
      if (!pressed || !BUTTONS[index]) return;
      if (!((state.held[BUTTONS[index]] ?? 0) > 0.7)) press(BUTTONS[index]);
      state.held[BUTTONS[index]] = 1;
      used = true;
    });
    return used;
  }

  function animate(pose, { dt, time, pointer }) {
    const { own, rival } = live;

    // Commandes relâchées peu à peu, vibration qui s'éteint.
    for (const name of Object.keys(state.held)) state.held[name] *= Math.exp(-dt * 6);
    state.rumble *= Math.exp(-dt * 7);
    live.surge = Math.min(1, live.surge + dt * 0.9);

    state.spin += state.spinSpeed * dt;
    state.spinSpeed *= Math.exp(-dt * 1.6);
    if (Math.abs(state.spinSpeed) < 1.2) {
      const rest = Math.round(state.spin / (2 * Math.PI)) * 2 * Math.PI;
      state.spin += (rest - state.spin) * (1 - Math.exp(-dt * 2.4));
    }

    // Sticks : le visiteur, ou le pointeur, ou une légère respiration.
    const wanted = { sticks: null };
    const played = pose.follow > 0.01 && readGamepad(wanted);
    if (!played) {
      const sway = 0.22 * pose.float;
      wanted.sticks = [
        [pointer.x * 0.8 * pose.follow + sway * Math.sin(time * 0.9), -pointer.y * 0.8 * pose.follow + sway * Math.cos(time * 0.7)],
        [pointer.x * 0.8 * pose.follow + sway * Math.sin(time * 0.8 + 2), -pointer.y * 0.8 * pose.follow + sway * Math.cos(time * 1.1 + 1)],
      ];
    }
    const reach = 1 - Math.exp(-dt * 12);
    state.sticks = state.sticks.map(([x, y], i) => [x + (wanted.sticks[i][0] - x) * reach, y + (wanted.sticks[i][1] - y) * reach]);

    // Touches allumées : au repos l'une après l'autre, en rythme sur la piste, au combat celles du tir.
    const pressed = { ...state.held };
    const light = (name, value) => {
      if (value > (pressed[name] ?? 0)) pressed[name] = value;
    };
    if (pose.idle > 0) {
      const beat = time * 0.9;
      TAPS.forEach((name, i) => {
        const since = ((beat - i) % 9 + 9) % 9;
        if (since < 1) light(name, 0.55 * pose.idle * Math.sin(Math.PI * since));
      });
    }
    if (pose.start > 0) light("start", pose.start * (0.7 + 0.3 * Math.sin(time * 3.2)));
    live.beat = pose.beat + time * 0.75 * pose.track;
    if (pose.track > 0.01) {
      const { pressed: hits, lanes } = hitsAt(live.beat);
      for (const [name, value] of Object.entries(hits)) light(name, value * pose.track);
      live.lanes = lanes;
      state.rumble = Math.max(state.rumble, 0.32 * pose.track * Math.max(...lanes));
      // Un stick frappé s'enfonce vers la note.
      if (hits.stickLeft) state.sticks[0][1] = Math.max(state.sticks[0][1], hits.stickLeft * 0.8);
      if (hits.stickRight) state.sticks[1][1] = Math.max(state.sticks[1][1], hits.stickRight * 0.8);
    }
    live.fight = fightAt(pose.fight, pose.finish);
    if (pose.rival > 0) for (const [name, value] of Object.entries(live.fight.pressed.own)) light(name, value);

    // Notre manette.
    const shake = state.rumble * 0.02 + pose.charge * 0.016 + live.fight.hurt.own * 0.03 * pose.rival;
    const jitter = (salt) => Math.sin(time * 71 + salt * 2.1) * Math.sin(time * 47 + salt) * shake;
    const recoil = live.fight.hurt.own * pose.rival;
    own.position.set(
      pose.bx + jitter(1) - 0.22 * recoil,
      pose.by + jitter(2) + Math.sin(time * 1.25) * 0.05 * pose.float,
      pose.bz + jitter(3) + 0.12 * recoil,
    );
    own.q = multiply(
      multiply(
        axisAngle(0, 1, 0, pointer.x * 0.42 * pose.follow + Math.sin(time * 0.7) * 0.06 * pose.float + state.spin),
        axisAngle(1, 0, 0, pointer.y * 0.3 * pose.follow + jitter(4) * 1.4),
      ),
      pose.q,
    );
    own.size = pose.size;
    own.light = pose.light * (1 - 0.35 * recoil) + 0.35 * pose.charge * (0.75 + 0.25 * Math.sin(time * 30));
    own.joined = 1 - smooth(pose.explode, 0, 0.3);
    // Son cœur bat quand on le voit.
    own.core = Math.max(own.light, (1 - own.joined) * (0.86 + 0.14 * Math.sin(time * 2.4)));
    placeParts(own.parts, { explode: pose.explode, pressed, sticks: state.sticks, drift: time });

    // Celle de l'adversaire.
    if (pose.rival > 0) {
      const hurt = live.fight.hurt.rival;
      rival.position.set(
        pose.rx + 0.24 * hurt + Math.sin(time * 60) * 0.02 * hurt,
        pose.ry + Math.sin(time * 1.1 + 2) * 0.05 * (1 - pose.burst),
        pose.rz - 0.12 * hurt,
      );
      rival.q = slerp(pose.rq, multiply(axisAngle(0, 0, 1, -0.5), pose.rq), 0.5 * hurt);
      rival.size = pose.rival;
      rival.light = 1 - 0.5 * hurt;
      rival.core = rival.light;
      rival.joined = 1 - smooth(pose.burst, 0, 0.1);
      placeParts(rival.parts, { burst: pose.burst, pressed: live.fight.pressed.rival, drift: time });
    }

    const { ball, focus } = frames.esport;
    ball.copy(own.position);
    if (pose.start > 0) worldSpot("start", focus);
    else focus.copy(pose.finish > 0 ? rival.position : own.position);
  }

  return { poke, animate };
}
