import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, Matrix4, OctahedronGeometry, PlaneGeometry, Quaternion, ShaderMaterial, Vector3,
} from "three";
import { poseOf, shared } from "../frame";
import { axisAngle, smooth } from "../math";
import { useMatcaps } from "../models";
import { LINES, MATCAP } from "../shaders";
import { useWordTexture } from "../word";
import { noteAt, notePlace, TRACK } from "./beats";
import { live, worldSpot } from "./life";

// Ce qui bouge autour de la manette : la piste de rythme et ses notes, les tirs du duel et les barres
// de vie.

const card = new PlaneGeometry(1, 1);
const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const matrix = new Matrix4();
const place = new Vector3();
const scale = new Vector3();
const quaternion = new Quaternion();

// --- Piste ---------------------------------------------------------------------------------------

const LENGTH = 74;
// Temps auquel le mot peint arrive devant la manette.
const WORD_BEAT = 25;
const float = (value) => value.toFixed(3);

const trackFragment = /* glsl */ `
  uniform vec3 uInk, uAccent;
  uniform float uAlpha, uBeat, uWord, uWordAt;
  uniform vec4 uLanes;
  uniform sampler2D uText;
  varying vec2 vGround;
  varying float vFar;
  ${LINES}

  void main() {
    vec2 px = fwidth(vGround);
    float x = abs(vGround.x);
    float away = ${float(TRACK.hit)} - vGround.y;
    float fade = 1.0 - smoothstep(16.0, 52.0, vFar);
    float inside = step(x, ${float(TRACK.half)});

    // Fond de la piste, plus dense au milieu.
    float alpha = inside * 0.07;
    vec3 color = uInk;

    // Séparations des couloirs et barre à chaque temps ; un temps sur quatre est marqué.
    float lines = min(abs(x), abs(x - 0.71));
    alpha = max(alpha, stroke(lines, 0.006, px.x) * 0.26 * inside);
    float beat = away / ${float(TRACK.step)} + uBeat;
    float bar = stroke(abs(fract(beat + 0.5) - 0.5) * ${float(TRACK.step)}, 0.012, px.y) * inside * step(0.0, away);
    float strong = 1.0 - step(0.5, abs(mod(floor(beat + 0.5), 4.0)));
    alpha = max(alpha, bar * mix(0.24, 0.6, strong) * (1.0 - smoothstep(0.1, 0.45, px.y)));

    // Mot peint sur la piste, qui arrive avec les notes.
    vec2 at = vec2(vGround.x / ${float(TRACK.half * 1.9)} + 0.5, (vGround.y - uWordAt) / 6.4 + 0.5);
    if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) alpha = max(alpha, texture2D(uText, vec2(at.x, 1.0 - at.y)).a * uWord * 0.9);

    // Couloirs qui s'allument quand une note tombe.
    float lane = vGround.x < -0.71 ? uLanes.x : vGround.x < 0.0 ? uLanes.y : vGround.x < 0.71 ? uLanes.z : uLanes.w;
    float lit = lane * inside * exp(-max(away, 0.0) * 0.34) * step(-0.2, away) * 0.55;
    // Bords et ligne de frappe, à la couleur de l'accent.
    float rail = stroke(abs(x - ${float(TRACK.half)}), 0.018, px.x);
    float glow = exp(-abs(x - ${float(TRACK.half)}) * 9.0) * 0.3;
    float hit = stroke(abs(away), 0.022, px.y) * inside + exp(-abs(away) * 7.0) * 0.28 * inside;
    float bright = max(max(rail, glow), max(hit, lit));
    float total = max(alpha, bright);
    color = mix(color, uAccent, clamp(bright / max(total, 0.001), 0.0, 1.0));

    total *= fade * uAlpha * smoothstep(-1.4, -0.4, away + 0.9);
    if (total < 0.004) discard;
    gl_FragColor = vec4(color, min(total, 1.0));
  }
`;

const groundVertex = /* glsl */ `
  varying vec2 vGround;
  varying float vFar;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    vGround = world.xz;
    vFar = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

export function Track() {
  const mesh = useRef(null);
  const text = useWordTexture();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: groundVertex,
        fragmentShader: trackFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uInk: shared.uInk,
          uAccent: shared.uAccent,
          uAlpha: { value: 0 },
          uBeat: { value: 0 },
          uWord: { value: 0 },
          uWordAt: { value: 0 },
          uLanes: { value: [0, 0, 0, 0] },
          uText: { value: text },
        },
      }),
    [text],
  );

  useFrame(() => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.track > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    const { uniforms } = mesh.current.material;
    uniforms.uAlpha.value = pose.track;
    uniforms.uBeat.value = live.beat;
    uniforms.uLanes.value = live.lanes;
    uniforms.uWord.value = pose.word;
    // Le mot suit le défilement seul : il arrive au même moment, quel que soit le temps passé à lire.
    uniforms.uWordAt.value = TRACK.hit - (WORD_BEAT - pose.beat) * TRACK.step;
  });

  return (
    <mesh
      ref={mesh}
      geometry={plane}
      material={material}
      position={[0, TRACK.y, TRACK.hit + 1.5 - LENGTH / 2]}
      scale={[4.4, 1, LENGTH]}
      frustumCulled={false}
      renderOrder={1}
    />
  );
}

// --- Notes : les pierres de la couronne ----------------------------------------------------------

const AHEAD = 13;

const gemVertex = /* glsl */ `
  attribute float aNear;
  varying vec3 vNormal2, vView;
  varying float vNear;
  void main() {
    vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vNormal2 = normalMatrix * mat3(instanceMatrix) * normal;
    vView = -view.xyz;
    vNear = aNear;
    gl_Position = projectionMatrix * view;
  }
`;

const gemFragment = /* glsl */ `
  uniform sampler2D uGold;
  uniform vec3 uAccent;
  uniform float uAlpha;
  varying vec3 vNormal2, vView;
  varying float vNear;
  ${MATCAP}
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(vView);
    vec3 color = mix(texture2D(uGold, matcapPoint(n, v)).rgb, uAccent, 0.55);
    color = mix(color, vec3(1.0), 0.55 * pow(max(dot(n, v), 0.0), 3.0));
    gl_FragColor = vec4(color, uAlpha * smoothstep(0.0, 0.25, vNear));
  }
`;

const glowVertex = /* glsl */ `
  attribute float aNear;
  varying vec2 vAt;
  varying float vNear;
  void main() {
    vAt = position.xz * 2.0;
    vNear = aNear;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const glowFragment = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uAlpha;
  varying vec2 vAt;
  varying float vNear;
  void main() {
    float d = length(vAt);
    float alpha = (exp(-d * d * 5.0) * 0.6 + exp(-d * d * 40.0) * 0.4) * smoothstep(1.0, 0.7, d) * uAlpha * smoothstep(0.0, 0.25, vNear);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uAccent, alpha);
  }
`;

const gem = new OctahedronGeometry(1, 0);
const landing = new Vector3();

export function Notes() {
  const [gold] = useMatcaps("gold");
  const gems = useRef(null);
  const glows = useRef(null);
  const materials = useMemo(() => {
    const uniforms = { uAccent: shared.uAccent, uGold: { value: gold }, uAlpha: { value: 0 } };
    const base = { transparent: true, depthWrite: false, uniforms };
    return [
      new ShaderMaterial({ ...base, vertexShader: gemVertex, fragmentShader: gemFragment }),
      new ShaderMaterial({ ...base, vertexShader: glowVertex, fragmentShader: glowFragment }),
    ];
  }, [gold]);

  useLayoutEffect(() => {
    for (const mesh of [gems.current, glows.current]) {
      mesh.geometry = mesh.geometry.clone();
      mesh.geometry.setAttribute("aNear", new InstancedBufferAttribute(new Float32Array(AHEAD), 1).setUsage(DynamicDrawUsage));
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    }
  }, []);

  useFrame(() => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.track > 0.004;
    gems.current.visible = shown;
    glows.current.visible = shown;
    if (!shown) return;
    const first = Math.ceil(live.beat);
    for (let i = 0; i < AHEAD; i += 1) {
      const index = first + i;
      const note = noteAt(index);
      const spot = note && notePlace(index, live.beat, worldSpot(note[1], landing).toArray(), AHEAD);
      const size = spot ? 1 : 0.0001;
      const near = spot?.near ?? 0;
      place.set(spot?.x ?? 0, spot?.y ?? 0, spot?.z ?? 0);
      quaternion.fromArray(axisAngle(0, 1, 0, live.beat * 1.7 + index));
      gems.current.setMatrixAt(i, matrix.compose(place, quaternion, scale.set(0.105 * size, 0.15 * size, 0.105 * size)));
      // Sa lumière reste posée sur la piste pendant qu'elle saute.
      place.y = TRACK.y + 0.01;
      const lift = spot ? 1 - 0.8 * smooth(spot.y - TRACK.y - 0.16, 0, 0.5) : 0.0001;
      glows.current.setMatrixAt(i, matrix.compose(place, quaternion.identity(), scale.set(0.95 * lift, 1, 0.95 * lift)));
      gems.current.geometry.attributes.aNear.setX(i, near);
      glows.current.geometry.attributes.aNear.setX(i, near * lift);
    }
    for (const mesh of [gems.current, glows.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.aNear.needsUpdate = true;
    }
    gems.current.material.uniforms.uAlpha.value = pose.track;
  });

  return (
    <>
      <instancedMesh ref={glows} args={[plane, materials[1], AHEAD]} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={gems} args={[gem, materials[0], AHEAD]} frustumCulled={false} renderOrder={6} />
    </>
  );
}

// --- Tirs : des comètes d'une manette à l'autre ---------------------------------------------------

const SLOTS = 3;

const boltVertex = /* glsl */ `
  attribute vec2 aKind;
  varying vec2 vAt, vKind;
  void main() {
    vAt = position.xy * 2.0;
    vKind = aKind;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const boltFragment = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uTime;
  varying vec2 vAt, vKind;
  void main() {
    // De la queue (-1) à la tête (1).
    float head = length(vec2(max(vAt.x - 0.55, 0.0) / 0.45, vAt.y));
    float tail = smoothstep(-1.0, 0.6, vAt.x);
    // Le coup final est un faisceau plein, les autres tirs s'effilent.
    float beam = step(1.5, vKind.y);
    float wide = mix(mix(0.12, 0.5, beam), 1.0, tail * tail);
    tail = mix(tail, smoothstep(-1.0, -0.8, vAt.x), beam);
    float across = abs(vAt.y) / wide;
    float glow = exp(-across * across * 3.2) * tail * (1.0 - smoothstep(0.55, 1.0, head));
    float core = exp(-across * across * 26.0) * tail * (1.0 - smoothstep(0.3, 0.8, head));
    float spark = 0.9 + 0.1 * sin(vAt.x * 5.0 - uTime * 22.0);
    float alpha = min(glow * 0.75 * spark + core, 1.0) * min(vKind.y, 1.0);
    if (alpha < 0.004) discard;
    vec3 tint = mix(uAccent, vec3(0.86, 0.93, 1.0), vKind.x);
    gl_FragColor = vec4(mix(tint, vec3(1.0), core * 0.85), alpha);
  }
`;

const from = new Vector3();
const to = new Vector3();
const along = new Vector3();
const facing = new Vector3();
const side = new Vector3();

export function Bolts() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: boltVertex,
        fragmentShader: boltFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { uAccent: shared.uAccent, uTime: shared.uTime },
      }),
    [],
  );

  useLayoutEffect(() => {
    mesh.current.geometry = mesh.current.geometry.clone();
    mesh.current.geometry.setAttribute("aKind", new InstancedBufferAttribute(new Float32Array(SLOTS * 2), 2).setUsage(DynamicDrawUsage));
    mesh.current.instanceMatrix.setUsage(DynamicDrawUsage);
  }, []);

  useFrame(({ camera }) => {
    const pose = poseOf("esport");
    const finishing = Boolean(pose) && pose.finish > 0 && pose.finish < 1;
    const shots = pose && pose.rival > 0.5 ? live.fight.shots.slice(0, SLOTS - 1) : [];
    const shown = finishing || shots.length > 0;
    mesh.current.visible = shown;
    if (!shown) return;

    const kinds = mesh.current.geometry.attributes.aKind;
    const draw = (slot, own, t, length, width, kind = 1) => {
      from.copy(own ? live.own.position : live.rival.position);
      to.copy(own ? live.rival.position : live.own.position);
      along.subVectors(to, from);
      const reach = along.length();
      along.divideScalar(reach);
      // La tête avance, la queue la suit : le tir s'étire en partant et s'écrase en arrivant.
      const head = 0.5 + (reach - 0.8) * t;
      const tail = Math.max(0.35, head - length);
      place.copy(from).addScaledVector(along, (head + tail) / 2);
      place.y += 0.16 * Math.sin(Math.PI * t);
      facing.subVectors(camera.position, place).normalize();
      side.crossVectors(facing, along).normalize();
      facing.crossVectors(along, side);
      matrix.makeBasis(along.multiplyScalar(head - tail), side.multiplyScalar(width), facing).setPosition(place);
      mesh.current.setMatrixAt(slot, matrix);
      kinds.setXY(slot, own ? 0 : 1, kind);
    };
    for (let slot = 0; slot < SLOTS; slot += 1) kinds.setXY(slot, 0, 0);
    shots.forEach(({ from: shooter, t }, slot) => draw(slot, shooter === "own", t, 1.7, 0.6));
    if (finishing) draw(SLOTS - 1, true, pose.finish, 5, 1.9, 2);
    kinds.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[card, material, SLOTS]} frustumCulled={false} renderOrder={7} />;
}

// --- Barres de vie -------------------------------------------------------------------------------

const BAR = { width: 2.1, height: 0.19 };

const barFragment = /* glsl */ `
  uniform vec3 uInk, uPaper, uAccent;
  uniform float uHealth, uGhost, uAlpha, uRival;
  varying vec2 vAt;
  void main() {
    // Barre inclinée, comme dans un jeu de combat. Celle d'en face se vide dans l'autre sens.
    vec2 size = vec2(${float(BAR.width / 2)}, ${float(BAR.height / 2)});
    vec2 p = vAt * size;
    p.x += p.y * mix(0.5, -0.5, uRival);
    float px = fwidth(p.y);
    vec2 gap = abs(p) - (size - vec2(0.05, 0.0));
    float box = max(gap.x, gap.y);
    if (box > 0.0) discard;
    float frame = smoothstep(-0.02 - px, -0.02, box);
    float at = clamp((mix(p.x, -p.x, uRival) + size.x - 0.05) / (2.0 * size.x - 0.1), 0.0, 1.0);
    float full = step(at, uHealth);
    float late = step(at, uGhost) * (1.0 - full);
    // Fines encoches tous les dixièmes.
    float notch = 1.0 - smoothstep(0.0, 0.012, abs(fract(at * 10.0 + 0.5) - 0.5) / 10.0 - 0.0015);
    vec3 color = mix(uPaper, mix(uAccent, uInk, uRival), full);
    color = mix(color, vec3(1.0, 0.36, 0.28), late);
    color = mix(color, uPaper, notch * full * 0.55);
    color = mix(color, uInk, frame);
    gl_FragColor = vec4(color, uAlpha * mix(0.72, 1.0, max(max(full, late), frame)));
  }
`;

const barVertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export function HealthBars() {
  const own = useRef(null);
  const rival = useRef(null);
  const materials = useMemo(
    () =>
      [0, 1].map(
        (camp) =>
          new ShaderMaterial({
            vertexShader: barVertex,
            fragmentShader: barFragment,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            uniforms: {
              uInk: shared.uInk,
              uPaper: shared.uPaper,
              uAccent: shared.uAccent,
              uHealth: { value: 1 },
              uGhost: { value: 1 },
              uAlpha: { value: 0 },
              uRival: { value: camp },
            },
          }),
      ),
    [],
  );

  useFrame(({ camera }) => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.bars > 0.004;
    for (const [mesh, name] of [[own.current, "own"], [rival.current, "rival"]]) {
      mesh.visible = shown;
      if (!shown) continue;
      mesh.position.copy(live[name].position);
      mesh.position.y += 1.12;
      mesh.quaternion.copy(camera.quaternion);
      const { uniforms } = mesh.material;
      uniforms.uHealth.value = live.fight.health[name];
      uniforms.uGhost.value = live.fight.ghost[name];
      uniforms.uAlpha.value = pose.bars;
    }
  });

  return (
    <>
      <mesh ref={own} geometry={card} material={materials[0]} scale={[BAR.width, BAR.height, 1]} frustumCulled={false} renderOrder={8} />
      <mesh ref={rival} geometry={card} material={materials[1]} scale={[BAR.width, BAR.height, 1]} frustumCulled={false} renderOrder={8} />
    </>
  );
}
