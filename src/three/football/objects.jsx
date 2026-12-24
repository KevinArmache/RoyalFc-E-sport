import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CircleGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, Matrix4, Quaternion, ShaderMaterial, Vector3,
} from "three";
import { frames, paints, poseOf } from "../frame";
import { useMatcap, useModel } from "../models";
import { MATCAP } from "../shaders";
import { lerp, smooth } from "../math";
import { CLUB, LANE, PITCH, RIVALS } from "./poses";

const matrix = new Matrix4();
const position = new Vector3();
const upright = new Quaternion();
const scale = new Vector3();

// Surface éclairée par une matière. Le but et les plots prennent la couleur de l'encre : noirs sur
// le papier blanc, blancs dans le noir.
const solidVertex = /* glsl */ `
  varying vec3 vNormal2, vView;
  varying float vHeight;
  void main() {
    #ifdef USE_INSTANCING
      mat4 local = modelViewMatrix * instanceMatrix;
    #else
      mat4 local = modelViewMatrix;
    #endif
    vec4 view = local * vec4(position, 1.0);
    vNormal2 = mat3(local) * normal;
    vView = -view.xyz;
    vHeight = 1.0 - uv.y;
    gl_Position = projectionMatrix * view;
  }
`;

const inkFragment = /* glsl */ `
  uniform sampler2D uWhite, uBlack;
  uniform float uDark, uAlpha, uStripe;
  varying vec3 vNormal2, vView;
  varying float vHeight;
  ${MATCAP}
  void main() {
    vec2 point = matcapPoint(normalize(vNormal2), normalize(vView));
    vec3 white = texture2D(uWhite, point).rgb * 1.06;
    vec3 black = texture2D(uBlack, point).rgb;
    float band = uStripe * step(0.44, vHeight) * step(vHeight, 0.68);
    vec3 color = mix(black, white, abs(uDark - band));
    gl_FragColor = vec4(min(color, 1.0) + dither(gl_FragCoord.xy), uAlpha);
  }
`;

function useInkMaterial(stripe = 0) {
  const white = useMatcap("white");
  const black = useMatcap("black");
  return useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: solidVertex,
        fragmentShader: inkFragment,
        uniforms: {
          uWhite: { value: white },
          uBlack: { value: black },
          uDark: paints.football.uDark,
          uAlpha: { value: 1 },
          uStripe: { value: stripe },
        },
      }),
    [white, black, stripe],
  );
}

export function Cones() {
  const geometry = useModel("cone");
  const material = useInkMaterial(1);
  const mesh = useRef(null);

  useFrame(() => {
    const pose = poseOf("football");
    const { ball, portrait } = frames.football;
    const shown = Boolean(pose) && pose.cones > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    for (let i = 0; i < LANE.cones; i += 1) {
      position.set(0, 0, -LANE.spacing * (i + 0.5));
      // Les plots sortent du sol l'un après l'autre. Sur un écran étroit, ceux que le ballon a
      // dépassés y rentrent : ils passeraient sous le texte.
      const passed = portrait ? smooth(position.z - ball.z, 0.5, 5) : 0;
      scale.setScalar(Math.max(0.001, smooth(pose.cones * 1.8 - i * 0.12) * (1 - passed)));
      mesh.current.setMatrixAt(i, matrix.compose(position, upright, scale));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, LANE.cones]} frustumCulled={false} />;
}

const netVertex = /* glsl */ `
  attribute vec2 uv1;
  uniform float uBulge;
  uniform vec3 uHit;
  varying float vShade;
  void main() {
    vec3 p = position;
    // Le ballon tire le filet vers le fond, davantage là où il est lâche.
    vec3 gap = p - uHit;
    float pull = exp(-dot(gap.xy, gap.xy) * 0.11) * step(p.z, -0.2) * uv1.x;
    p.z -= uBulge * pull * 2.9;
    p.y += uBulge * pull * 0.25;
    vShade = 0.55 + 0.45 * uv1.x + pull * uBulge;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const netFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uAlpha;
  varying float vShade;
  void main() {
    gl_FragColor = vec4(uInk, uAlpha * min(vShade, 1.0) * 0.62);
  }
`;

export function Goal() {
  const frameGeometry = useModel("goal");
  const netGeometry = useModel("net");
  const post = useInkMaterial();
  const group = useRef(null);
  const net = useRef(null);
  const netMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: netVertex,
        fragmentShader: netFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uInk: paints.football.uInk,
          uAlpha: { value: 1 },
          uBulge: { value: 0 },
          uHit: { value: new Vector3(-7.2, 5.9, -4) },
        },
      }),
    [],
  );

  useFrame(() => {
    const pose = poseOf("football");
    const shown = Boolean(pose) && pose.goal > 0.004;
    group.current.visible = shown;
    if (!shown) return;
    group.current.scale.y = Math.max(0.001, pose.goal);
    const { uniforms } = net.current.material;
    uniforms.uAlpha.value = pose.goal;
    uniforms.uBulge.value = pose.bulge;
  });

  return (
    <group ref={group} position={[0, 0, PITCH.goalLine]}>
      <mesh geometry={frameGeometry} material={post} />
      <mesh ref={net} geometry={netGeometry} material={netMaterial} renderOrder={3} />
    </group>
  );
}

// --- Joueurs vus du dessus : pastilles pleines pour le club, cercles pour l'adversaire -----------

const TEAM = [...CLUB.map((spot) => [spot, 1]), ...RIVALS.map((spot) => [spot, 0])];
const disc = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);

const teamVertex = /* glsl */ `
  attribute float aClub;
  varying float vRadius, vClub;
  void main() {
    vRadius = length(position.xz);
    vClub = aClub;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const teamFragment = /* glsl */ `
  uniform vec3 uInk, uPaper;
  varying float vRadius, vClub;
  void main() {
    float px = fwidth(vRadius);
    float ring = smoothstep(0.74 - px, 0.74 + px, vRadius);
    float edge = 1.0 - smoothstep(1.0 - px * 1.5, 1.0, vRadius);
    gl_FragColor = vec4(mix(uPaper, uInk, max(vClub, ring)), edge);
  }
`;

export function Team() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: teamVertex,
        fragmentShader: teamFragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uInk: paints.football.uInk, uPaper: paints.football.uPaper },
      }),
    [],
  );

  useLayoutEffect(() => {
    const clubs = new Float32Array(TEAM.map(([, club]) => club));
    mesh.current.geometry.setAttribute("aClub", new InstancedBufferAttribute(clubs, 1));
    mesh.current.instanceMatrix.setUsage(DynamicDrawUsage);
  }, []);

  useFrame(() => {
    const pose = poseOf("football");
    const shown = Boolean(pose) && pose.team > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    TEAM.forEach(([[x, z, toX, toZ, start = 0, end = 1], club], i) => {
      const grow = smooth(pose.team * 2.2 - (i % 11) * 0.11);
      const run = smooth(pose.pass, start, end);
      position.set(lerp(x, toX, run), 0.05 + i * 0.002, lerp(z, toZ, run));
      scale.setScalar(Math.max(0.001, (club ? 6.4 : 5.6) * grow));
      mesh.current.setMatrixAt(i, matrix.compose(position, upright, scale));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[disc, material, TEAM.length]} frustumCulled={false} renderOrder={2} />;
}

// --- Couronne ------------------------------------------------------------------------------------

const chromeFragment = /* glsl */ `
  uniform sampler2D uChrome;
  uniform float uAlpha;
  varying vec3 vNormal2, vView;
  ${MATCAP}
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(vView);
    if (!gl_FrontFacing) n = -n;
    // La couronne s'évase : ses faces regardent le sol. Redressées, elles prennent les reflets du
    // studio et la ligne d'horizon, comme un métal poli.
    vec3 lifted = normalize(n + vec3(0.0, 0.36, 0.0));
    vec3 color = texture2D(uChrome, matcapPoint(lifted, v)).rgb;
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.65);
    color *= gl_FrontFacing ? 1.0 : 0.6;
    gl_FragColor = vec4(min(color, 1.0) + dither(gl_FragCoord.xy), uAlpha);
  }
`;

export function Crown() {
  const geometry = useModel("crown");
  const chrome = useMatcap("chrome");
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: solidVertex,
        fragmentShader: chromeFragment,
        side: DoubleSide,
        transparent: true,
        uniforms: { uChrome: { value: chrome }, uAlpha: { value: 0 } },
      }),
    [chrome],
  );

  useFrame(() => {
    const pose = poseOf("football");
    const { ball } = frames.football;
    const shown = Boolean(pose) && pose.crown > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    mesh.current.position.set(ball.x, ball.y + pose.crownY * (1 - pose.squash * 0.9), ball.z);
    mesh.current.rotation.set(0, pose.crownTurn, 0);
    mesh.current.material.uniforms.uAlpha.value = pose.crown;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={4} />;
}
