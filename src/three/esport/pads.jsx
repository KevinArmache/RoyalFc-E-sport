import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Color, DoubleSide, NoColorSpace, ShaderMaterial, Vector3 } from "three";
import { CROWN_MARK } from "@/components/site/marks";
import { frames, paints, poseOf, uTime } from "../frame";
import { axisAngle, multiply } from "../math";
import { useMatcaps, useModel } from "../models";
import { CUT_FRAGMENT, CUT_VERTEX, MATCAP } from "../shaders";
import { live } from "./life";
import { CENTRE, PARTS } from "./pad";

const COUNT = PARTS.length;
const LIGHTS = ["ringLeft", "ringRight", "startRing"];
const ICONS = ["keyUp", "keyRight", "keyDown", "keyLeft", "start"];

// Matière de chaque pièce : -1 cœur, 0 lumière, 1 coque, 2 poignée, 3 plastique brillant, 4 gomme.
const kindOf = (name) => {
  if (name === "core") return -1;
  if (LIGHTS.includes(name)) return 0;
  if (name === "front" || name === "back") return 1;
  if (name.startsWith("grip")) return 2;
  return name.startsWith("stick") ? 4 : 3;
};

const vertexShader = /* glsl */ `
  uniform vec4 uMove[${COUNT}]; // place, lumière de la commande
  uniform vec4 uTurn[${COUNT}];
  uniform vec4 uPivot[${COUNT}]; // milieu de la pièce, demi-largeur
  uniform vec2 uKind[${COUNT}]; // matière, icône
  uniform float uTime;
  varying vec3 vNormal2, vView, vRest;
  varying vec3 vIcon;
  varying float vKind, vLit, vOpen;
  ${CUT_VERTEX}

  vec3 turn(vec4 q, vec3 p) {
    return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p);
  }

  void main() {
    int index = int(uv.x * ${COUNT}.0);
    vec4 move = uMove[index];
    vec4 pivot = uPivot[index];
    vec3 local = position - pivot.xyz;
    // Le coeur se consume quand la manette vole en éclats.
    if (index == 0) local *= 1.0 - move.w;
    // Contre l'autre équipe, les commandes proches de la ligne flottent devant la coque.
    float loose = uKind[index].x > 2.5 || uKind[index].x == 0.0 ? 1.0 : 0.0;
    float peel = peelAt(pivot.xyz) * loose * (0.6 + 0.4 * sin(uTime * 1.1 + float(index) * 1.7));
    local = turn(uTurn[index], local) * (1.0 - 0.12 * peel) + pivot.xyz + move.xyz + vec3(pivot.xy * 0.25, 0.42) * peel;
    vec4 view = modelViewMatrix * vec4(local, 1.0);
    vNormal2 = normalMatrix * turn(uTurn[index], normal);
    vView = -view.xyz;
    vRest = position;
    vIcon = vec3((position.xy - pivot.xy) / pivot.w, uKind[index].y);
    vKind = uKind[index].x;
    vLit = move.w;
    vOpen = 1.0 - uv.y;
    gl_Position = projectionMatrix * view;
    vCut = cutAt(gl_Position);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uBody, uGloss, uIcons;
  uniform vec3 uGlow;
  uniform float uLight, uCore, uJoined, uSurge, uDeep, uTime;
  varying vec3 vNormal2, vView, vRest;
  varying vec3 vIcon;
  varying float vKind, vLit, vOpen;
  ${MATCAP}
  ${CUT_FRAGMENT}

  // Lumière qui déborde des anneaux et de la jointure sur la coque. Mêmes places que dans le modèle.
  float spill(vec3 p) {
    vec2 at = p.xy - vec2(${(-CENTRE[0]).toFixed(4)}, ${(-CENTRE[1]).toFixed(4)});
    float start = abs(length(at - vec2(0.0, 0.3203)) - 0.165);
    float sticks = abs(length(vec2(abs(at.x) - 0.3984, at.y + 0.1406)) - 0.221);
    float seam = abs(length(at - vec2(0.0, 0.5625)) - 1.1016);
    float front = smoothstep(-0.02, 0.12, p.z);
    return front * (0.5 * exp(-start * 19.0) + 0.42 * exp(-sticks * 19.0)) + 0.34 * exp(-seam * 26.0);
  }

  // Coeur à nu : ambre profond, parcouru de veines en nid d'abeille où le courant se propage.
  vec3 energy(vec3 p, float heart) {
    vec2 at = p.xy * 6.5;
    const vec2 r = vec2(1.0, 1.7320508);
    vec2 a = mod(at, r) - r * 0.5, b = mod(at - r * 0.5, r) - r * 0.5;
    vec2 cell = abs(dot(a, a) < dot(b, b) ? a : b);
    float edge = 0.5 - max(cell.x, dot(cell, vec2(0.5, 0.8660254)));
    float px = fwidth(at.x) + fwidth(at.y);
    float vein = 1.0 - smoothstep(0.025, 0.045 + px, edge);
    float wave = 0.5 + 0.5 * sin(length(p.xy) * 7.0 - uTime * 3.0);
    float rim = pow(1.0 - heart, 2.0);
    return uGlow * (0.16 + 0.2 * wave + 0.75 * rim + vein * (0.35 + 0.65 * wave)) + vec3(0.55) * vein * wave * wave;
  }

  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(vView);
    vec2 point = matcapPoint(n, v);
    // Vague de lumière partie du bouton Start.
    float wave = length(vRest.xy - vec2(0.0, 0.46)) - uSurge * 2.4;
    float light = uLight + 1.1 * exp(-wave * wave * 26.0) * (1.0 - uSurge);
    vec3 color;

    float heart = max(dot(n, v), 0.0);
    if (vKind < 0.5) {
      // Pièces lumineuses : blanches au milieu, colorées au bord.
      float power = vKind < -0.5 ? uCore : light;
      color = mix(uGlow, vec3(1.0), 0.5 * heart * heart * min(power, 1.0)) * (0.16 + 0.92 * power);
      if (vKind < -0.5 && uJoined < 1.0) color = mix(energy(vRest, heart) * uCore, color, uJoined);
    } else {
      bool gloss = vKind > 2.5 && vKind < 3.5;
      color = gloss ? texture2D(uGloss, point).rgb : texture2D(uBody, point).rgb;
      // Plus de contraste : une coque bien noire, des reflets francs.
      if (!gloss) color *= mix(1.0, 0.3 + 1.5 * color.r, uDeep);
      if (vKind > 3.5) color *= 0.8;
      else if (vKind > 1.5 && vKind < 2.5) {
        // Grain des poignées, visible de près seulement.
        vec2 p = vRest.xy * 34.0;
        float near = 1.0 - smoothstep(0.15, 0.45, max(fwidth(p.x), fwidth(p.y)));
        vec2 cell = fract(vec2(p.x + p.y, p.x - p.y)) - 0.5;
        color *= 0.84 - 0.26 * near * smoothstep(0.24, 0.1, length(cell));
      }
      // Creux entre les pièces : à l'ombre quand la manette est montée.
      color *= mix(1.0, vOpen, 0.25 + 0.7 * uJoined);
      // La coque reste noire : au-delà de sa pleine lumière, seuls les anneaux éblouissent.
      if (!gloss) color += uGlow * spill(vRest) * min(light, 1.05) * uJoined * (0.35 + 0.65 * vOpen);
      else {
        float touched = vLit;
        if (vIcon.z > -0.5 && max(abs(vIcon.x), abs(vIcon.y)) < 1.0) {
          vec2 at = vec2((vIcon.x * 0.5 + 0.5 + vIcon.z) / ${ICONS.length}.0, vIcon.y * 0.5 + 0.5);
          float icon = texture2D(uIcons, at).a;
          color = mix(color, mix(uGlow, vec3(1.0), 0.75 * touched), icon * min(light, 1.0) * (0.62 + 0.38 * touched));
        }
        color += uGlow * touched * (0.2 + 0.3 * heart);
      }
    }
    gl_FragColor = vec4(min(burn(color), 1.0) + dither(gl_FragCoord.xy), 1.0);
  }
`;

// Icônes des touches, tirées du logo et des deux sports : étoile, éclair, ballon, pierre, couronne.
// Dessinées dans un carré de 64.
const DRAWINGS = [
  "M32 9L38.6 24.4L55.3 25.9L42.7 36.9L46.5 53.2L32 44.6L17.5 53.2L21.3 36.9L8.7 25.9L25.4 24.4Z",
  "M37.5 7L15 36H29.5L26 57L49 27H34.5Z",
  "M32 8.5C45 8.5 55.5 19 55.5 32S45 55.5 32 55.5S8.5 45 8.5 32S19 8.5 32 8.5ZM32 21L21.6 28.6L25.6 40.8H38.4L42.4 28.6Z",
  "M32 7L57 32L32 57L7 32ZM32 20.5L20.5 32L32 43.5L43.5 32Z",
  CROWN_MARK,
];

function iconSheet() {
  const cell = 256;
  const canvas = document.createElement("canvas");
  canvas.width = cell * DRAWINGS.length;
  canvas.height = cell;
  const context = canvas.getContext("2d");
  DRAWINGS.forEach((path, index) => {
    // Une marge autour de l'icône, plus large sur les touches rondes.
    const scale = (cell / 64) * (index === 4 ? 0.72 : 0.6);
    context.setTransform(scale, 0, 0, scale, index * cell + cell / 2 - 32 * scale, cell / 2 - 32 * scale);
    context.fill(new Path2D(path), "evenodd");
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Milieu et demi-largeur de chaque pièce, retrouvés dans le modèle. Un stick tourne autour de son pied.
function pivots({ attributes: { position, uv } }) {
  const low = Array.from({ length: COUNT }, () => new Vector3(Infinity, Infinity, Infinity));
  const high = Array.from({ length: COUNT }, () => new Vector3(-Infinity, -Infinity, -Infinity));
  const point = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    const part = Math.floor(uv.getX(i) * COUNT);
    point.fromBufferAttribute(position, i);
    low[part].min(point);
    high[part].max(point);
  }
  const values = new Float32Array(COUNT * 4);
  PARTS.forEach((name, i) => {
    const z = name.startsWith("stick") ? low[i].z + 0.04 : (low[i].z + high[i].z) / 2;
    values.set([(low[i].x + high[i].x) / 2, (low[i].y + high[i].y) / 2, z, (high[i].x - low[i].x) / 2], i * 4);
  });
  return values;
}

const kinds = new Float32Array(COUNT * 2);
PARTS.forEach((name, i) => kinds.set([kindOf(name), ICONS.indexOf(name)], i * 2));

// Lumière de l'adversaire : un blanc froid, dans les deux thèmes.
const COLD = { value: new Color(0.86, 0.93, 1) };

// Les deux manettes : la nôtre, graphite et ambre, et celle de l'adversaire, blanche.
export function Pads() {
  const model = useModel("pad");
  const [graphite, white, black] = useMatcaps("graphite", "white", "black");
  const own = useRef(null);
  const rival = useRef(null);

  const { geometry, materials } = useMemo(() => {
    const centred = model.clone().translate(-CENTRE[0], -CENTRE[1], -CENTRE[2]);
    const pivot = pivots(centred);
    const icons = iconSheet();
    const make = (parts, body, glow, deep) =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uMove: { value: parts.move },
          uTurn: { value: parts.turn },
          uPivot: { value: pivot },
          uKind: { value: kinds },
          uBody: { value: body },
          uGloss: { value: black },
          uIcons: { value: icons },
          uTime,
          uGlow: glow,
          uLight: { value: 1 },
          uCore: { value: 1 },
          uJoined: { value: 1 },
          uSurge: { value: 1 },
          uDeep: { value: deep },
          uCut: frames.esport.cut,
          uBurn: paints.esport.uAccent,
        },
      });
    return {
      geometry: centred,
      materials: [make(live.own.parts, graphite, paints.esport.uAccent, 1), make(live.rival.parts, white, COLD, 0)],
    };
  }, [model, graphite, white, black]);

  useFrame(() => {
    const pose = poseOf("esport");
    own.current.visible = Boolean(pose);
    rival.current.visible = Boolean(pose) && pose.rival > 0.004;
    if (!pose) return;
    for (const [mesh, pad] of [[own.current, live.own], [rival.current, live.rival]]) {
      if (!mesh.visible) continue;
      mesh.position.copy(pad.position);
      mesh.quaternion.fromArray(pad.q);
      mesh.scale.setScalar(Math.max(pad.size, 0.001));
      mesh.material.uniforms.uLight.value = pad.light;
      mesh.material.uniforms.uCore.value = pad.core;
      mesh.material.uniforms.uJoined.value = pad.joined;
    }
    own.current.material.uniforms.uSurge.value = live.surge;
  });

  return (
    <>
      <mesh ref={own} geometry={geometry} material={materials[0]} frustumCulled={false} />
      <mesh ref={rival} geometry={geometry} material={materials[1]} frustumCulled={false} />
    </>
  );
}

// --- Couronne ------------------------------------------------------------------------------------

const crownVertex = /* glsl */ `
  varying vec3 vNormal2, vView;
  varying float vGem;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal2 = normalMatrix * normal;
    vView = -view.xyz;
    vGem = uv.x;
    gl_Position = projectionMatrix * view;
  }
`;

const crownFragment = /* glsl */ `
  uniform sampler2D uGold;
  uniform vec3 uGlow;
  uniform float uAlpha, uLight;
  varying vec3 vNormal2, vView;
  varying float vGem;
  ${MATCAP}
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(vView);
    if (!gl_FrontFacing) n = -n;
    // La couronne s'évase : redressées, ses faces prennent les reflets du studio.
    vec3 lifted = normalize(n + vec3(0.0, 0.34, 0.0));
    // Sans le bord de l'image, où l'or perd sa couleur.
    vec3 color = texture2D(uGold, (matcapPoint(lifted, v) - 0.5) * 0.9 + 0.5).rgb;
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.55) * (gl_FrontFacing ? 1.0 : 0.55);
    // De l'or jusque dans les reflets, jamais de gris.
    color.gb = min(color.gb, color.r * vec2(0.92, 0.68));
    // L'intérieur renvoie la lumière des pierres : un or profond plutôt qu'un gris.
    if (!gl_FrontFacing) color = mix(color, uGlow * (0.3 + 0.9 * color.r), 0.75);
    if (vGem > 0.5) color = mix(uGlow, vec3(1.0), 0.25 + 0.6 * pow(max(dot(n, v), 0.0), 3.0)) * (0.55 + 0.45 * uLight);
    gl_FragColor = vec4(min(color, 1.0) + dither(gl_FragCoord.xy), uAlpha);
  }
`;

const seat = new Vector3();

export function Crown() {
  const geometry = useModel("crown-esport");
  const [gold] = useMatcaps("gold");
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: crownVertex,
        fragmentShader: crownFragment,
        side: DoubleSide,
        transparent: true,
        uniforms: { uGold: { value: gold }, uGlow: paints.esport.uAccent, uAlpha: { value: 0 }, uLight: { value: 1 } },
      }),
    [gold],
  );

  useFrame(() => {
    const pose = poseOf("esport");
    const shown = Boolean(pose) && pose.crown > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    const { position, q } = live.own;
    const { quaternion, scale } = mesh.current;
    quaternion.fromArray(q);
    // Posée sur la tranche, elle suit la manette.
    mesh.current.position.copy(position).add(seat.set(0, pose.crownY, -0.04).applyQuaternion(quaternion));
    quaternion.fromArray(multiply(q, axisAngle(0, 1, 0, pose.crownTurn)));
    scale.setScalar(0.75);
    mesh.current.material.uniforms.uAlpha.value = pose.crown;
    mesh.current.material.uniforms.uLight.value = pose.light;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={4} />;
}
