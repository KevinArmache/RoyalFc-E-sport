import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Color, DoubleSide, NoColorSpace, ShaderMaterial, Vector3 } from "three";
import { frames, paints, poseOf, uTime } from "../frame";
import { axisAngle, multiply } from "../math";
import { useMatcap, useModel } from "../models";
import { CUT_FRAGMENT, CUT_VERTEX, MATCAP } from "../shaders";
import { live } from "./life";
import { CENTRE, PARTS, SPOTS } from "./pad";

const COUNT = PARTS.length;
const LIGHTS = ["strip", "ringLeft", "ringRight"];
const SHELL = ["back", "shellLeft", "shellRight", "touchpad"];
const ICONS = ["keyUp", "keyRight", "keyDown", "keyLeft", "cross"];

// Matière de chaque pièce : -1 cœur, 0 lumière, 1 coque, 2 pièce centrale, 3 plastique brillant, 4 gomme,
// 5 couronne allumée.
const kindOf = (name) => {
  if (name === "core") return -1;
  if (LIGHTS.includes(name)) return 0;
  if (SHELL.includes(name)) return 1;
  if (name === "centre") return 2;
  if (name.startsWith("stick")) return 4;
  return name === "start" ? 5 : 3;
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

  // Lumière qui déborde sur la coque : bande du pavé tactile, puits des sticks, pied des coques. En
  // millimètres, avec les mêmes formules que le modèle (pad_shape.py).
  float spill(vec2 at, float front) {
    float s = abs(at.x);
    vec2 q = vec2((s - 27.6 - 0.2 * (at.y - 13.0)) * 0.9806, 13.4 - at.y) + 7.0;
    float strip = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 8.45);
    float sticks = abs(length(vec2(s - 27.0, at.y + 3.5)) - 12.4);
    float t = max(18.0 - at.y, 0.0);
    float line = abs(s - 30.6 - 0.2 * max(at.y - 18.0, 0.0) - 44.0 * (1.0 - exp(-t * t / (t + 10.0) / 48.0))) * 0.86;
    return front * (0.6 * exp(-strip * 0.3) + 0.26 * exp(-sticks * 0.34) + 0.3 * exp(-line * 0.42));
  }

  // Grille du haut-parleur, sous le pavé tactile : cinq trous puis quatre, en quinconce.
  float speaker(vec2 at) {
    float low = step(at.y, 6.7);
    float x = at.x + 1.55 * low;
    vec2 cell = vec2((fract(x / 3.1 + 0.5) - 0.5) * 3.1, at.y - mix(8.0, 5.4, low));
    float px = fwidth(at.x) + fwidth(at.y);
    return (1.0 - smoothstep(0.8, 0.95 + px, length(cell))) * step(abs(at.x), 7.7 - 1.55 * low);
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
    // Vague de lumière partie de la couronne.
    float wave = length(vRest.xy - vec2(${SPOTS.start[0].toFixed(3)}, ${SPOTS.start[1].toFixed(3)})) - uSurge * 2.4;
    float light = uLight + 1.1 * exp(-wave * wave * 26.0) * (1.0 - uSurge);
    vec3 color;
    vec2 at = (vRest.xy + vec2(${CENTRE[0].toFixed(4)}, ${CENTRE[1].toFixed(4)})) * 64.0;
    float front = smoothstep(-0.02, 0.12, vRest.z + 0.3 * smoothstep(0.0, -0.9, vRest.y));

    float heart = max(dot(n, v), 0.0);
    if (vKind < 0.5) {
      // Pièces lumineuses : blanches au milieu, colorées au bord.
      float power = vKind < -0.5 ? uCore : light;
      color = mix(uGlow, vec3(1.0), 0.5 * heart * heart * min(power, 1.0)) * (0.16 + 0.92 * power);
      if (vKind < -0.5) {
        // Montée, la manette ne laisse voir du coeur que les deux fils au pied des coques.
        color *= vOpen;
        if (uJoined < 1.0) color = mix(energy(vRest, heart) * uCore, color, uJoined);
      }
    } else if (vKind > 4.5) {
      // La couronne du club, à la place du bouton d'accueil : en or allumé, avec ses reflets.
      float power = 0.2 + 0.8 * min(light, 1.1) + 0.35 * vLit;
      color = mix(uGlow, vec3(1.0), min(0.3 * heart * heart + 0.45 * vLit, 0.8)) * power * mix(0.55, 1.0, vOpen);
      color += 0.35 * texture2D(uGloss, point).rgb;
    } else {
      bool gloss = vKind > 2.5 && vKind < 3.5;
      bool satin = vKind > 1.5 && vKind < 2.5;
      // Coque mate, pièce centrale et touches en noir plus brillant.
      color = gloss || satin ? texture2D(uGloss, point).rgb : texture2D(uBody, point).rgb;
      // Plus de contraste : une coque bien noire, des reflets francs.
      if (satin) color *= 0.8 * (1.0 - 0.8 * speaker(at) * front);
      else if (!gloss) color *= mix(1.0, 0.3 + 1.5 * color.r, uDeep);
      if (vKind > 3.5) color *= 0.8;
      else if (!gloss && !satin) {
        // Grain des poignées, au dos et visible de près seulement.
        vec2 p = vRest.xy * 34.0;
        float near = 1.0 - smoothstep(0.15, 0.45, max(fwidth(p.x), fwidth(p.y)));
        vec2 cell = fract(vec2(p.x + p.y, p.x - p.y)) - 0.5;
        color *= 1.0 - 0.26 * near * (1.0 - front) * smoothstep(0.1, -0.2, vRest.y) * smoothstep(0.24, 0.1, length(cell));
      }
      // Creux entre les pièces : à l'ombre quand la manette est montée.
      color *= mix(1.0, vOpen, 0.25 + 0.7 * uJoined);
      // La coque reste noire : au-delà de sa pleine lumière, seules les bandes éblouissent.
      if (!gloss) color += uGlow * spill(at, front) * min(light, 1.05) * uJoined * (0.35 + 0.65 * vOpen);
      else {
        float touched = vLit;
        if (vIcon.z > -0.5 && max(abs(vIcon.x), abs(vIcon.y)) < 1.0) {
          vec2 place = vec2((vIcon.x * 0.5 + 0.5 + vIcon.z) / ${ICONS.length}.0, vIcon.y * 0.5 + 0.5);
          float icon = texture2D(uIcons, place).a;
          color = mix(color, mix(uGlow, vec3(1.0), 0.75 * touched), icon * min(light, 1.0) * (0.62 + 0.38 * touched));
        }
        color += uGlow * touched * (0.2 + 0.3 * heart);
      }
    }
    gl_FragColor = vec4(min(burn(color), 1.0) + dither(gl_FragCoord.xy), 1.0);
  }
`;

// Dessins des touches, au trait, et flèches de la croix. Tracés dans un carré de 64.
const DRAWINGS = [
  "M32 11L53 47.5H11Z",
  "M53 32A21 21 0 1 1 11 32A21 21 0 1 1 53 32Z",
  "M14 14L50 50M50 14L14 50",
  "M13.5 13.5H50.5V50.5H13.5Z",
  "M32 7L35.4 12.4H28.6ZM57 32L51.6 35.4V28.6ZM32 57L28.6 51.6H35.4ZM7 32L12.4 28.6V35.4Z",
];

function iconSheet() {
  const cell = 256;
  const canvas = document.createElement("canvas");
  canvas.width = cell * DRAWINGS.length;
  canvas.height = cell;
  const context = canvas.getContext("2d");
  DRAWINGS.forEach((path, index) => {
    // La croix occupe toute sa case, les touches rondes gardent une marge.
    const cross = index === 4;
    const scale = (cell / 64) * (cross ? 1 : 0.62);
    context.setTransform(scale, 0, 0, scale, index * cell + cell / 2 - 32 * scale, cell / 2 - 32 * scale);
    context.lineWidth = 5.5;
    context.lineJoin = "round";
    context.lineCap = "round";
    if (cross) context.fill(new Path2D(path));
    else context.stroke(new Path2D(path));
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
  const graphite = useMatcap("graphite");
  const white = useMatcap("white");
  const black = useMatcap("black");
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
  const gold = useMatcap("gold");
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
