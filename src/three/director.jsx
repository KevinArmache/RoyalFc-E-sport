import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AlwaysDepth, BufferAttribute, BufferGeometry, DoubleSide, ShaderMaterial } from "three";
import { frames, syncColors, TEAMS, uTime } from "./frame";
import { axisAngle, multiply } from "./math";
import { isShared, seam, seamPlane, SIDES, tickSeam } from "./seam";
import { locate, story, subscribeStory } from "./story";
import { worlds } from "./worlds";

const OPENING = { enter: 1, u: 0, v: 0, leave: 0 };

// Pose de l'objet à sa place dans la page, selon le défilement.
function poseInPage(state, view) {
  const { team, chapters, anchor } = state.source;
  const world = worlds[team];
  const place = world ? locate(chapters, state.y, view.visible) : null;
  if (!place) return null;

  const placed = { ...view, anchor };
  const typeAt = (phase) => chapters[phase.index].type;
  state.type = typeAt(place.to && place.blend > 0.5 ? place.to : place.from);
  const pose = world.poseAt(typeAt(place.from), place.from, placed);
  if (!place.to) return pose;
  const eased = place.blend * place.blend * (3 - 2 * place.blend);
  return world.mixPose(pose, world.poseAt(typeAt(place.to), place.to, placed), eased);
}

// Pose d'une équipe quand les deux se partagent l'écran : l'objet va de sa place dans la page (home) au
// milieu de l'écran, ou en revient. Sans place dans la page, il passe par le bas.
function poseInMiddle(team, home, view) {
  const pull = seam.pull[team];
  if (pull === 0) return home;
  const { x, y, r } = seam.anchor;
  // Celui qui gagne du terrain s'approche un peu.
  const anchor = { x, y, r: r * (1 + 0.05 * SIDES[team] * seam.at) };
  const middle = worlds[team].poseAt("hero", OPENING, { ...view, anchor });
  const pose = home ? worlds[team].mixPose(home, middle, pull) : { ...middle, py: middle.py + (1 - pull) * 1.2 };
  if (seam.turn[team]) pose.q = multiply(axisAngle(0, 1, 0, seam.turn[team]), pose.q);
  return pose;
}

// Caméra autour du point visé. Le décalage de l'image place ce point où la page le demande, sans
// déformer l'objet.
function placeCamera(camera, pose, { width, height, visible }) {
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
}

// Traduit le défilement en image : trouve le chapitre, demande sa pose à l'univers de l'équipe, qui y
// ajoute sa vie propre, puis place la caméra.
export function Director() {
  // source : dernière page racontée. L'objet peut en partir encore quand elle a déjà disparu.
  const motion = useRef({ y: null, team: null, lookX: 0, lookY: 0, type: null, source: null, time: 0 });

  useEffect(() => {
    const state = motion.current;
    const read = () => {
      const { team, chapters, anchor } = story;
      if (chapters.length > 0) state.source = { team, chapters, anchor };
      syncColors();
    };
    read();
    const observer = new MutationObserver(syncColors);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme", "data-section"] });
    const unsubscribe = subscribeStory((event) => {
      if (event.type === "poke") worlds[story.team]?.poke(event, state.type);
      else read();
    });
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, []);

  // Le défilement, la caméra et les valeurs partagées changent à chaque image, hors du rendu React.
  useFrame(({ size, clock }, delta) => {
    tickSeam();
    const state = motion.current;
    const dt = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    const { width, height } = size;
    const visible = story.visible || height;
    const view = { width, height, visible, portrait: width / visible < 1.1 ? 1 : 0 };
    const both = isShared() && seam.anchor !== null;

    if (story.chapters.length > 0) {
      // Position adoucie : la scène glisse même quand le doigt avance par à-coups. Après un saut (lien
      // vers un chapitre, autre équipe), elle rejoint directement sa place.
      const target = window.scrollY;
      if (state.y === null || state.team !== story.team || Math.abs(target - state.y) > visible * 1.5) state.y = target;
      state.team = story.team;
      state.y += (target - state.y) * (1 - Math.exp(-dt * 13));
    } else if (!both || time < state.time) {
      // L'horloge repart de zéro quand la scène se réveille : l'objet avait déjà quitté l'écran.
      state.source = null;
    }
    state.time = time;
    uTime.value = time;

    const look = 1 - Math.exp(-dt * 5);
    state.lookX += (story.pointer.x - state.lookX) * look;
    state.lookY += (story.pointer.y - state.lookY) * look;

    const home = state.source && poseInPage(state, view);
    const [a, b, c] = both ? seamPlane(seam.at, seam.view) : [];
    for (const team of TEAMS) {
      const frame = frames[team];
      let pose = state.source?.team === team ? home : null;
      if (both) pose = seam.ready[team] && seam.at !== -SIDES[team] ? poseInMiddle(team, pose, view) : null;
      frame.pose = pose;
      if (!pose) continue;

      frame.portrait = view.portrait;
      worlds[team].animate(pose, { dt, time, type: state.type, pointer: { x: state.lookX, y: state.lookY } });
      placeCamera(frame.camera, pose, view);
      const reach = frame.camera.position.distanceTo(frame.focus);
      frame.radius = pose.size / (2 * Math.tan((pose.fov * Math.PI) / 360) * Math.sqrt(Math.max(reach * reach - pose.size * pose.size, 0.01)));
      if (both) {
        const scale = SIDES[team] / seam.anchor.r;
        frame.cut.value.set((a * width * scale) / 2, (-b * height * scale) / 2, ((a * width + b * height) / 2 + c) * scale, seam.peel);
      } else frame.cut.value.w = 0;
    }
  });

  return null;
}

// --- Dessin --------------------------------------------------------------------------------------

// Les quatre coins, à l'écran, de tout ce qui est au-delà de la ligne pour une équipe.
function coverOtherSide(corners, team, { width, height }) {
  const [a, b, c] = seamPlane(seam.at, seam.view);
  const far = 4 * (width + height);
  let i = 0;
  for (const across of [0, far * SIDES[team]]) {
    for (const along of [-far, far]) {
      const x = -c * a - b * along + a * across;
      const y = -c * b + a * along + b * across;
      corners.setXYZ(i, (x / width) * 2 - 1, 1 - (y / height) * 2, 0);
      i += 1;
    }
  }
  corners.needsUpdate = true;
}

// Dessine la scène, une fois que tout a pris sa place. Deux équipes à l'écran : l'une, puis l'autre,
// chacune derrière un cache transparent qui couvre l'autre côté de la ligne. Le cache est une vraie
// surface : son bord est lissé comme celui des objets. groups : la scène de chaque équipe.
export function Painter({ groups }) {
  const cover = useRef(null);
  const [geometry, material] = useMemo(() => {
    const quad = new BufferGeometry();
    quad.setAttribute("position", new BufferAttribute(new Float32Array(12), 3));
    quad.setIndex([0, 1, 2, 2, 1, 3]);
    return [
      quad,
      new ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, -0.9999, 1.0); }",
        fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
        colorWrite: false,
        depthFunc: AlwaysDepth,
        side: DoubleSide,
      }),
    ];
  }, []);

  useFrame(({ gl, scene, size }) => {
    const cut = isShared() && seam.anchor !== null;
    cover.current.visible = cut;
    gl.autoClear = false;
    gl.clear();
    for (const team of TEAMS) {
      const { pose, camera } = frames[team];
      if (!pose) continue;
      for (const [id, group] of Object.entries(groups.current)) if (group) group.visible = id === team;
      if (cut) coverOtherSide(cover.current.geometry.attributes.position, team, size);
      gl.clearDepth();
      gl.render(scene, camera);
    }
    gl.autoClear = true;
  }, 1);

  return <mesh ref={cover} geometry={geometry} material={material} frustumCulled={false} renderOrder={-100} />;
}
