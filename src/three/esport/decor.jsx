import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, DoubleSide, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { frame, poseOf, shared } from "../frame";
import { live } from "./life";

// Décor autour de la manette : halo et rayons, circuits du logo, sol de l'arène.

const card = new PlaneGeometry(1, 1);
const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const away = new Vector3();

// --- Halo et rayons, derrière la manette ---------------------------------------------------------

const auraFragment = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uTime, uHalo, uRays, uDark;
  varying vec2 vAt;
  void main() {
    float d = length(vAt);
    float halo = exp(-d * d * 9.0) * mix(0.62, 0.34, uDark) * uHalo;
    float rays = 0.0;
    if (uRays > 0.0) {
      // Faisceaux de projecteurs, qui tournent lentement.
      float angle = atan(vAt.y, vAt.x);
      float beam = pow(0.5 + 0.5 * sin(angle * 8.0 + uTime * 0.16), 3.0) * 0.7 + pow(0.5 + 0.5 * sin(angle * 5.0 - uTime * 0.11), 5.0) * 0.5;
      rays = beam * smoothstep(0.02, 0.2, d) * smoothstep(1.0, 0.25, d) * uRays * mix(0.6, 0.3, uDark);
    }
    float alpha = (halo + rays) * smoothstep(1.0, 0.7, d);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uAccent, min(alpha, 1.0));
  }
`;

const flatVertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export function Aura() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: flatVertex,
        fragmentShader: auraFragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uAccent: shared.uAccent, uTime: shared.uTime, uDark: shared.uDark, uHalo: { value: 0 }, uRays: { value: 0 } },
      }),
    [],
  );

  useFrame(({ camera }) => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.halo + pose.rays > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    // Toujours face à la caméra, un peu en retrait.
    camera.getWorldDirection(away);
    mesh.current.position.copy(live.own.position).addScaledVector(away, 1.6);
    mesh.current.position.y += 0.5 * pose.rays;
    mesh.current.quaternion.copy(camera.quaternion);
    mesh.current.scale.setScalar(6.4 + 4.6 * pose.rays);
    mesh.current.material.uniforms.uHalo.value = pose.halo * (0.8 + 0.2 * Math.min(pose.light, 1)) + 0.3 * (1 - live.surge) ** 2;
    mesh.current.material.uniforms.uRays.value = pose.rays;
  });

  return <mesh ref={mesh} geometry={card} material={material} frustumCulled={false} renderOrder={-3} />;
}

// --- Circuits : les ailes du logo, où le courant circule -----------------------------------------

const REACH = 3.4;

// Pistes en coudes à 45 degrés, comme sur une carte électronique, avec un point au bout.
function circuitGeometry() {
  const positions = [];
  const data = [];
  const index = [];
  const width = 0.0085;

  function ribbon(points, seed) {
    let along = 0;
    points.forEach(([x, y], i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      if (i > 0) along += Math.hypot(x - before[0], y - before[1]);
      const enter = [x - before[0], y - before[1]];
      const leave = [after[0] - x, after[1] - y];
      const a = i > 0 ? Math.atan2(enter[1], enter[0]) : Math.atan2(leave[1], leave[0]);
      const b = i < points.length - 1 ? Math.atan2(leave[1], leave[0]) : a;
      let half = (b - a) / 2;
      if (half > Math.PI / 2) half -= Math.PI;
      if (half < -Math.PI / 2) half += Math.PI;
      const normal = a + half + Math.PI / 2;
      const reach = width / Math.cos(half);
      const start = positions.length / 3;
      for (const side of [1, -1]) {
        positions.push(x + Math.cos(normal) * reach * side, y + Math.sin(normal) * reach * side, 0);
        data.push(along, seed);
      }
      if (i > 0) index.push(start - 2, start - 1, start, start - 1, start + 1, start);
    });
    // Le point au bout de la piste.
    const [cx, cy] = points.at(-1);
    const centre = positions.length / 3;
    const sides = 12;
    positions.push(cx, cy, 0);
    data.push(along, seed);
    for (let i = 0; i < sides; i += 1) {
      const angle = (i / sides) * Math.PI * 2;
      positions.push(cx + Math.cos(angle) * 0.034, cy + Math.sin(angle) * 0.034, 0);
      data.push(along, seed);
      index.push(centre, centre + 1 + i, centre + 1 + ((i + 1) % sides));
    }
  }

  // [hauteur au départ, premier coude, montée, longueur, second coude, montée]
  const traces = [
    [0.62, 0.5, 0.75, 0.55, 0, 0], [0.48, 0.72, 0.6, 0.35, 0.3, 0.6], [0.34, 0.95, 0.34, 0.8, 0, 0], [0.2, 1.05, 0.2, 0.45, 0.28, 0.55],
    [0.06, 1.2, 0, 1.0, 0, 0], [-0.08, 1.05, -0.18, 0.7, -0.22, 0.3], [-0.22, 0.95, -0.36, 0.3, 0, 0], [-0.36, 0.7, -0.5, 0.75, 0, 0],
  ];
  for (const side of [-1, 1]) {
    traces.forEach(([y, first, rise, length, second, more], i) => {
      const bend = 0.95 + first * 0.55;
      const points = [[0.7 * side, y], [bend * side, y]];
      let x = bend + Math.abs(rise);
      let height = y + rise;
      if (rise) points.push([x * side, height]);
      x += length;
      points.push([x * side, height]);
      if (second) {
        x += Math.abs(second);
        height += second;
        points.push([x * side, height], [(x + more) * side, height]);
      }
      ribbon(points, (i * 0.37 + (side > 0 ? 0.19 : 0)) % 1);
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("aData", new BufferAttribute(new Float32Array(data), 2));
  geometry.setIndex(index);
  return geometry;
}

const circuitVertex = /* glsl */ `
  attribute vec2 aData;
  varying vec2 vData;
  varying float vSide;
  void main() {
    vData = aData;
    vSide = abs(position.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const circuitFragment = /* glsl */ `
  uniform vec3 uInk, uAccent;
  uniform float uTime, uAlpha, uTrace, uSurge;
  varying vec2 vData;
  varying float vSide;
  void main() {
    float along = vData.x;
    if (along > uTrace * ${REACH.toFixed(1)}) discard;
    // Une impulsion parcourt chaque piste, puis attend son tour.
    float head = fract(uTime * 0.11 + vData.y) * 7.0;
    float late = head - along;
    float pulse = step(0.0, late) * exp(-late * 3.2);
    // Vague lancée quand on appuie, et pointe du tracé quand la manette s'allume.
    float front = along - uSurge * 4.2;
    pulse = max(pulse, exp(-front * front * 5.0) * (1.0 - uSurge) * 1.4);
    float tip = uTrace * ${REACH.toFixed(1)} - along;
    pulse = max(pulse, exp(-tip * 5.0) * step(uTrace, 0.999));
    float edge = 1.0 - smoothstep(2.0, 3.1, vSide);
    float alpha = (0.2 + 0.8 * min(pulse, 1.0)) * edge * uAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uInk, uAccent, min(0.25 + pulse * 2.0, 1.0)), alpha);
  }
`;

export function Circuit() {
  const mesh = useRef(null);
  const geometry = useMemo(() => circuitGeometry(), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: circuitVertex,
        fragmentShader: circuitFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uInk: shared.uInk, uAccent: shared.uAccent, uTime: shared.uTime, uAlpha: { value: 0 }, uTrace: { value: 1 }, uSurge: { value: 1 },
        },
      }),
    [],
  );

  useFrame(({ camera }) => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.circuit > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    camera.getWorldDirection(away);
    mesh.current.position.copy(live.own.position).addScaledVector(away, 0.75);
    mesh.current.quaternion.copy(camera.quaternion);
    const { uniforms } = mesh.current.material;
    uniforms.uAlpha.value = pose.circuit;
    uniforms.uTrace.value = pose.trace;
    uniforms.uSurge.value = live.surge;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={-2} />;
}

// --- Sol de l'arène : trame de points et flaques de lumière sous les manettes --------------------

const floorVertex = /* glsl */ `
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

const floorFragment = /* glsl */ `
  uniform vec3 uInk, uAccent;
  uniform vec2 uOwn, uRival, uMiddle;
  uniform float uAlpha, uRivalry, uTracked;
  varying vec2 vGround;
  varying float vFar;
  void main() {
    vec2 at = vGround / 0.42;
    float px = max(fwidth(at.x), fwidth(at.y));
    vec2 cell = fract(at) - 0.5;
    float dots = (1.0 - smoothstep(0.07, 0.07 + max(px, 0.02) * 1.5, length(cell))) * (1.0 - smoothstep(0.35, 0.9, px));
    // La trame s'éteint loin des manettes : le texte de la page reste sur un fond uni.
    vec2 m = vGround - uMiddle;
    float fade = (1.0 - smoothstep(7.0, 20.0, vFar)) * exp(-dot(m, m) * 0.05);
    vec2 a = vGround - uOwn, b = vGround - uRival;
    float ours = exp(-dot(a, a) * 0.55);
    float theirs = exp(-dot(b, b) * 0.6) * uRivalry;
    // Sous la piste, rien : elle a son propre dessin.
    float clear = mix(1.0, smoothstep(1.5, 2.1, abs(vGround.x)), uTracked);
    float alpha = (dots * (0.24 + 0.6 * ours + 0.4 * theirs) * fade + ours * 0.2 * (1.0 - uTracked)) * uAlpha * clear;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(uInk, uAccent, clamp(ours * 1.4 - theirs * 0.5, 0.0, 1.0)), alpha);
  }
`;

export function Floor() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uInk: shared.uInk,
          uAccent: shared.uAccent,
          uOwn: { value: new Vector2() },
          uRival: { value: new Vector2() },
          uMiddle: { value: new Vector2() },
          uRivalry: { value: 0 },
          uTracked: { value: 0 },
          uAlpha: { value: 0 },
        },
      }),
    [],
  );

  useFrame(() => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.floor > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    const { uniforms } = mesh.current.material;
    const { own, rival } = live;
    uniforms.uAlpha.value = pose.floor;
    uniforms.uOwn.value.set(own.position.x, own.position.z);
    uniforms.uRival.value.set(rival.position.x, rival.position.z);
    uniforms.uMiddle.value.set((own.position.x + pose.rx * pose.rival) / 2, (own.position.z + pose.rz * pose.rival) / 2);
    uniforms.uRivalry.value = pose.rival * (1 - pose.burst);
    uniforms.uTracked.value = pose.track > 0 ? 1 : 0;
    mesh.current.position.set(frame.ball.x * 0.5, pose.track > 0 ? -0.95 : -1.25, 0);
  });

  return <mesh ref={mesh} geometry={plane} material={material} scale={[60, 1, 60]} renderOrder={-1} />;
}
