import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { frame, shared, syncColors } from "./frame";
import { axisAngle, bump, clamp, easeOut, multiply } from "./math";
import { mixPose, poseAt } from "./football/poses";
import { locate, story, subscribeStory } from "./story";

const GRAVITY = 26;
// Coup de pied au dernier chapitre : le ballon part au loin, puis revient en roulant.
const KICK = { away: 0.85, back: 1.9, reach: 58 };

// Traduit le défilement en image : trouve le chapitre, calcule la pose, y ajoute la vie propre du
// ballon (flottement, regard vers le pointeur, gestes), puis place la caméra.
export function Director() {
  const motion = useRef({
    y: null, lookX: 0, lookY: 0, hop: 0, hopSpeed: 0, dent: 0, spin: 0, spinSpeed: 0, kick: null, type: null,
  });

  useEffect(() => {
    syncColors();
    const observer = new MutationObserver(syncColors);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme", "data-section"] });
    const unsubscribe = subscribeStory((event) => {
      if (event.type !== "poke") return;
      const state = motion.current;
      if (event.gesture === "spin") state.spinSpeed = clamp(state.spinSpeed + event.dx * 0.045, -16, 16);
      else if (state.type === "join") state.kick ??= 0;
      else {
        state.hopSpeed = 7.4;
        state.spinSpeed += 5;
      }
    });
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, []);

  // Le défilement, la caméra et les valeurs partagées changent à chaque image, hors du rendu React.
  useFrame(({ camera, size, clock }, delta) => {
    const state = motion.current;
    const dt = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    const { width, height } = size;
    const visible = story.visible || height;

    // Position adoucie : la scène glisse même quand le doigt avance par à-coups. Après un saut
    // (lien vers un chapitre), elle rejoint directement sa place.
    const target = window.scrollY;
    if (state.y === null || Math.abs(target - state.y) > visible * 1.5) state.y = target;
    state.y += (target - state.y) * (1 - Math.exp(-dt * 13));

    const place = locate(story.chapters, state.y, visible);
    if (!place) {
      frame.pose = null;
      return;
    }

    const view = { width, height, visible, portrait: width / visible < 1.1 ? 1 : 0, anchor: story.anchor };
    const typeAt = (phase) => story.chapters[phase.index].type;
    let pose = poseAt(typeAt(place.from), place.from, view);
    if (place.to) {
      const eased = place.blend * place.blend * (3 - 2 * place.blend);
      pose = mixPose(pose, poseAt(typeAt(place.to), place.to, view), eased);
    }
    frame.portrait = view.portrait;
    state.type = typeAt(place.to && place.blend > 0.5 ? place.to : place.from);

    // Rebond et élan donnés par le visiteur.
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

    const look = 1 - Math.exp(-dt * 5);
    state.lookX += (story.pointer.x - state.lookX) * look;
    state.lookY += (story.pointer.y - state.lookY) * look;

    const sway = Math.sin(time * 0.7) * 0.07 * pose.float;
    pose.q = multiply(
      multiply(
        axisAngle(0, 1, 0, state.lookX * 0.5 * pose.follow + sway + state.spin),
        axisAngle(1, 0, 0, state.lookY * 0.34 * pose.follow),
      ),
      pose.q,
    );
    pose.squash += state.dent;
    frame.ball.set(pose.bx, pose.by + Math.sin(time * 1.25) * 0.075 * pose.float + state.hop * pose.size, pose.bz);

    if (state.kick !== null) {
      state.kick += dt;
      const { away, back, reach } = KICK;
      const out = clamp(state.kick / away);
      const home = easeOut(clamp((state.kick - away) / back));
      const z = state.kick < away ? -reach * (1 - (1 - out) ** 1.7) : -reach * (1 - home);
      frame.ball.z += z;
      frame.ball.y += state.kick < away ? 9 * bump(out, 0, 1) : 1.6 * bump(state.kick, away, away + 0.5);
      pose.q = multiply(axisAngle(1, 0, 0, z), pose.q);
      if (state.kick >= away + back) state.kick = null;
    }

    // Caméra autour du point visé. Le décalage de l'image place ce point où la page le demande,
    // sans déformer le ballon.
    const { dist, yaw, pitch } = pose;
    camera.fov = pose.fov;
    camera.near = Math.max(0.05, dist * 0.04);
    camera.far = dist * 6 + 400;
    camera.position.set(
      pose.tx + dist * Math.sin(yaw) * Math.cos(pitch),
      pose.ty + dist * Math.sin(pitch),
      pose.tz + dist * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    if (pose.roll) camera.rotateZ(pose.roll);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, width / 2 - pose.px * width, height / 2 - pose.py * visible, width, height);
    camera.updateMatrixWorld();

    const reach = camera.position.distanceTo(frame.ball);
    frame.radius = pose.size / (2 * Math.tan((pose.fov * Math.PI) / 360) * Math.sqrt(Math.max(reach * reach - pose.size * pose.size, 0.01)));
    frame.pose = pose;
    shared.uTime.value = time;
  });

  return null;
}
