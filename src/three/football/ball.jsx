import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, NoColorSpace, ShaderMaterial, Vector3, Vector4 } from "three";
import { FOOTBALL_MARK } from "@/components/site/marks";
import { frames, paints, poseOf, uTime } from "../frame";
import { useMatcap, useModel } from "../models";
import { CUT_FRAGMENT, CUT_VERTEX, MATCAP } from "../shaders";

const PANELS = 32;

const vertexShader = /* glsl */ `
  attribute vec2 uv1;
  uniform float uExplode, uTime, uPortrait;
  uniform vec3 uCentres[${PANELS}];
  uniform vec4 uScatter[${PANELS}]; // place au loin, ordre d'arrivée
  uniform vec4 uTumble[${PANELS}];  // axe, tours
  varying vec3 vNormal2, vView;
  varying vec2 vFlat;
  varying float vEdge, vPanel, vUp, vAway;
  ${CUT_VERTEX}

  vec3 turn(vec3 p, vec3 axis, float angle) {
    float c = cos(angle), s = sin(angle);
    return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
  }

  void main() {
    int index = int(uv1.x * ${PANELS}.0);
    vec3 centre = uCentres[index];
    vec4 far = uScatter[index];
    vec4 tumble = uTumble[index];

    // Les panneaux arrivent l'un après l'autre : le ballon se construit sous les yeux.
    float away = clamp(uExplode * 1.9 - far.w * 0.9, 0.0, 1.0);
    away = away * away * (3.0 - 2.0 * away);
    // Contre l'autre équipe, ceux qui touchent la ligne se soulèvent et tournoient.
    float peel = peelAt(centre) * (0.55 + 0.45 * sin(uTime * 0.9 + far.w * 30.0));
    float angle = tumble.w * away + uTime * 0.16 * tumble.w * away * 0.2 + tumble.w * 0.16 * peel;
    vec3 local = turn(position - centre, tumble.xyz, angle);
    vec3 drift = vec3(sin(uTime * 0.5 + far.w * 40.0), cos(uTime * 0.42 + far.w * 25.0), 0.0) * 0.12;
    vec3 spot = centre * (1.0 + 0.5 * sin(3.14159 * away) + 0.34 * peel) + (far.xyz + drift) * away;

    // Un panneau qui dérive sous le texte se réduit jusqu'à disparaître : à gauche sur un écran large,
    // en bas sur un écran étroit.
    vec4 place = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
    vec2 screen = place.xy / max(place.w, 0.01);
    float free = smoothstep(-0.22, 0.06, mix(screen.x + 0.02, screen.y - 0.02, uPortrait));
    local *= mix(1.0, free, smoothstep(0.02, 0.22, away)) * (1.0 - 0.3 * peel);

    vec4 world = modelMatrix * vec4(spot + local, 1.0);
    vec4 view = viewMatrix * world;
    vec3 n = turn(normal, tumble.xyz, angle);
    vNormal2 = normalMatrix * n;
    vUp = normalize(mat3(modelMatrix) * n).y;
    vView = -view.xyz;
    vFlat = vec2(uv.x, 1.0 - uv.y);
    vEdge = 1.0 - uv1.y;
    vPanel = floor(uv1.x * ${PANELS}.0);
    vAway = max(away, peel);
    gl_Position = projectionMatrix * view;
    vCut = cutAt(gl_Position);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uWhite, uBlack, uPrint;
  uniform float uGround;
  varying vec3 vNormal2, vView;
  varying vec2 vFlat;
  varying float vEdge, vPanel, vUp, vAway;
  ${MATCAP}
  ${CUT_FRAGMENT}

  // Petits creux du cuir, en quinconce.
  float leather(vec2 p) {
    const vec2 r = vec2(1.0, 1.7320508);
    vec2 a = mod(p, r) - r * 0.5;
    vec2 b = mod(p - r * 0.5, r) - r * 0.5;
    return smoothstep(0.0, 0.11, min(dot(a, a), dot(b, b)));
  }

  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(vView);

    // Relief du cuir, seulement quand il est assez grand pour se voir.
    vec2 p = vFlat * 34.0;
    float near = 1.0 - smoothstep(0.1, 0.3, max(fwidth(p.x), fwidth(p.y)));
    if (near > 0.0 && vEdge < 0.97) {
      float h = leather(p) * 0.0028 * near;
      vec3 dx = dFdx(vView), dy = dFdy(vView);
      vec3 r1 = cross(dy, n), r2 = cross(n, dx);
      float det = dot(dx, r1);
      n = normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
    }

    vec2 point = matcapPoint(n, v);
    vec3 white = min(texture2D(uWhite, point).rgb * 1.07, 1.0);
    vec3 black = texture2D(uBlack, point).rgb;
    bool pentagon = vPanel < 11.5;
    vec3 color = pentagon ? black : white;

    // Couronne du club imprimée sur les pentagones.
    if (pentagon && vEdge < 0.96) color = mix(color, white, texture2D(uPrint, vFlat).a);

    // Couture : le bord des panneaux plonge dans l'ombre.
    color *= 1.0 - 0.5 * smoothstep(0.9, 1.0, vEdge) * (pentagon ? 0.6 : 1.0) * (1.0 - 0.6 * vAway);
    // Ombre du sol sur le dessous.
    color *= 1.0 - 0.42 * uGround * smoothstep(0.35, -0.95, vUp);
    gl_FragColor = vec4(burn(color) + dither(gl_FragCoord.xy), 1.0);
  }
`;

// Suite de nombres fixe : les panneaux se dispersent toujours de la même façon.
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

// Centre de chaque panneau, retrouvé dans le modèle.
function panelCentres({ attributes: { position, uv1 } }) {
  const centres = Array.from({ length: PANELS }, () => new Vector3());
  for (let i = 0; i < position.count; i += 1) {
    const centre = centres[Math.floor(uv1.getX(i) * PANELS)];
    centre.x += position.getX(i);
    centre.y += position.getY(i);
    centre.z += position.getZ(i);
  }
  return centres.map((centre) => centre.normalize());
}

function scatter(centres) {
  const next = random(20261);
  // Du bas vers le haut, avec un peu de désordre.
  const order = centres.map((centre, i) => ({ i, rank: centre.y + (next() - 0.5) * 0.9 })).sort((a, b) => b.rank - a.rank);
  const ranks = [];
  order.forEach(({ i }, position) => {
    ranks[i] = 1 - position / (PANELS - 1);
  });
  return {
    far: centres.map((centre, i) => {
      const distance = 2.2 + 3.4 * next();
      return new Vector4(
        centre.x * distance * 1.5 + (next() - 0.5) * 2.4,
        centre.y * distance * 1.1 + (next() - 0.5) * 2.4,
        centre.z * distance * 0.9 + (next() - 0.5) * 1.6,
        ranks[i],
      );
    }),
    tumble: centres.map(() => {
      const axis = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize();
      return new Vector4(axis.x, axis.y, axis.z, (next() > 0.5 ? 1 : -1) * (2.4 + next() * 4));
    }),
  };
}

function crownPrint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d");
  // Seule la couronne de la marque : son tracé s'arrête avant le ballon et le bandeau.
  context.setTransform(6.1, 0, 0, 6.1, 256 - 32 * 6.1, 256 - 15.4 * 6.1);
  context.fill(new Path2D(FOOTBALL_MARK.slice(0, FOOTBALL_MARK.indexOf("Z") + 1)));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function Ball() {
  const geometry = useModel("ball");
  const white = useMatcap("white");
  const black = useMatcap("black");
  const root = useRef(null);
  const body = useRef(null);

  const material = useMemo(() => {
    const centres = panelCentres(geometry);
    const { far, tumble } = scatter(centres);
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime,
        uExplode: { value: 0 },
        uPortrait: { value: 0 },
        uGround: { value: 0 },
        uCut: frames.football.cut,
        uBurn: paints.esport.uAccent,
        uCentres: { value: centres },
        uScatter: { value: far },
        uTumble: { value: tumble },
        uWhite: { value: white },
        uBlack: { value: black },
        uPrint: { value: crownPrint() },
      },
    });
  }, [geometry, white, black]);

  useFrame(() => {
    const pose = poseOf("football");
    root.current.visible = Boolean(pose);
    if (!pose) return;
    const { size, squash, q } = pose;
    root.current.position.copy(frames.football.ball);
    root.current.scale.set(size * (1 + squash * 0.5), size * (1 - squash), size * (1 + squash * 0.5));
    body.current.quaternion.fromArray(q);
    const { uniforms } = body.current.material;
    uniforms.uExplode.value = pose.explode;
    uniforms.uPortrait.value = frames.football.portrait;
    uniforms.uGround.value = pose.shadow;
  });

  return (
    <group ref={root}>
      <mesh ref={body} geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
