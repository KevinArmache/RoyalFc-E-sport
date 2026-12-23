import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { frame, shared, syncColors } from "./frame";
import { locate, story, subscribeStory } from "./story";
import { worlds } from "./worlds";

// Traduit le défilement en image : trouve le chapitre, demande sa pose à l'univers de l'équipe, qui y
// ajoute sa vie propre, puis place la caméra.
export function Director() {
  const motion = useRef({ y: null, team: null, lookX: 0, lookY: 0, type: null });

  useEffect(() => {
    syncColors();
    const observer = new MutationObserver(syncColors);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme", "data-section"] });
    const unsubscribe = subscribeStory((event) => {
      if (event.type === "poke") worlds[story.team]?.poke(event, motion.current.type);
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
    const world = worlds[story.team];

    // Position adoucie : la scène glisse même quand le doigt avance par à-coups. Après un saut (lien
    // vers un chapitre, autre équipe), elle rejoint directement sa place.
    const target = window.scrollY;
    if (state.y === null || state.team !== story.team || Math.abs(target - state.y) > visible * 1.5) state.y = target;
    state.team = story.team;
    state.y += (target - state.y) * (1 - Math.exp(-dt * 13));

    const place = world ? locate(story.chapters, state.y, visible) : null;
    if (!place) {
      frame.pose = null;
      return;
    }

    const view = { width, height, visible, portrait: width / visible < 1.1 ? 1 : 0, anchor: story.anchor };
    const typeAt = (phase) => story.chapters[phase.index].type;
    let pose = world.poseAt(typeAt(place.from), place.from, view);
    if (place.to) {
      const eased = place.blend * place.blend * (3 - 2 * place.blend);
      pose = world.mixPose(pose, world.poseAt(typeAt(place.to), place.to, view), eased);
    }
    state.type = typeAt(place.to && place.blend > 0.5 ? place.to : place.from);

    const look = 1 - Math.exp(-dt * 5);
    state.lookX += (story.pointer.x - state.lookX) * look;
    state.lookY += (story.pointer.y - state.lookY) * look;

    frame.team = story.team;
    frame.portrait = view.portrait;
    world.animate(pose, { dt, time, type: state.type, pointer: { x: state.lookX, y: state.lookY } });

    // Caméra autour du point visé. Le décalage de l'image place ce point où la page le demande,
    // sans déformer l'objet.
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

    const reach = camera.position.distanceTo(frame.focus);
    frame.radius = pose.size / (2 * Math.tan((pose.fov * Math.PI) / 360) * Math.sqrt(Math.max(reach * reach - pose.size * pose.size, 0.01)));
    frame.pose = pose;
    shared.uTime.value = time;
  });

  return null;
}
