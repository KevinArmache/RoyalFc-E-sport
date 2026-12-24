// Vie propre du ballon, par-dessus la pose : flottement, regard vers le pointeur, rebond, élan, et
// coup de pied au dernier chapitre.

import { frames } from "../frame";
import { axisAngle, bump, clamp, easeOut, multiply } from "../math";

const GRAVITY = 26;
// Le ballon part au loin, puis revient en roulant.
const KICK = { away: 0.85, back: 1.9, reach: 58 };

export function createLife() {
  const { ball, focus } = frames.football;
  const state = { hop: 0, hopSpeed: 0, dent: 0, spin: 0, spinSpeed: 0, kick: null };

  function poke({ gesture, dx }, type) {
    if (gesture === "spin") state.spinSpeed = clamp(state.spinSpeed + dx * 0.045, -16, 16);
    else if (type === "join") state.kick ??= 0;
    else {
      state.hopSpeed = 7.4;
      state.spinSpeed += 5;
    }
  }

  function animate(pose, { dt, time, pointer }) {
    if (state.hopSpeed !== 0 || state.hop > 0) {
      state.hopSpeed -= GRAVITY * dt;
      state.hop += state.hopSpeed * dt;
      if (state.hop <= 0) {
        state.dent = clamp(-state.hopSpeed * 0.022, 0, 0.2);
        state.hopSpeed = state.hopSpeed < -2.4 ? -state.hopSpeed * 0.52 : 0;
        state.hop = 0;
      }
    }
    state.dent *= Math.exp(-dt * 11);
    state.spin += state.spinSpeed * dt;
    state.spinSpeed *= Math.exp(-dt * 1.5);
    // Une fois l'élan épuisé, la couronne revient de face.
    if (Math.abs(state.spinSpeed) < 1.2) {
      const rest = Math.round(state.spin / (2 * Math.PI)) * 2 * Math.PI;
      state.spin += (rest - state.spin) * (1 - Math.exp(-dt * 2.2));
    }

    const sway = Math.sin(time * 0.7) * 0.07 * pose.float;
    pose.q = multiply(
      multiply(
        axisAngle(0, 1, 0, pointer.x * 0.5 * pose.follow + sway + state.spin),
        axisAngle(1, 0, 0, pointer.y * 0.34 * pose.follow),
      ),
      pose.q,
    );
    pose.squash += state.dent;
    ball.set(pose.bx, pose.by + Math.sin(time * 1.25) * 0.075 * pose.float + state.hop * pose.size, pose.bz);

    if (state.kick !== null) {
      state.kick += dt;
      const { away, back, reach } = KICK;
      const out = clamp(state.kick / away);
      const home = easeOut(clamp((state.kick - away) / back));
      const z = state.kick < away ? -reach * (1 - (1 - out) ** 1.7) : -reach * (1 - home);
      ball.z += z;
      ball.y += state.kick < away ? 9 * bump(out, 0, 1) : 1.6 * bump(state.kick, away, away + 0.5);
      pose.q = multiply(axisAngle(1, 0, 0, z), pose.q);
      if (state.kick >= away + back) state.kick = null;
    }
    focus.copy(ball);
  }

  return { poke, animate };
}
