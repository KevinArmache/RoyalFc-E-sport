import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, DoubleSide, NoColorSpace, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import { frame, shared } from "../frame";
import { LINES } from "../shaders";
import { story, subscribeStory } from "../story";
import { LANE, PASSES, PITCH } from "./poses";

const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const vertexShader = /* glsl */ `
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

const base = { vertexShader, transparent: true, depthWrite: false, side: DoubleSide };

// --- Sol d'entraînement : trame de points, couloir et mot peint ----------------------------------

const trainingFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uDots, uLane, uWord;
  uniform vec2 uCentre;
  uniform sampler2D uText;
  varying vec2 vGround;
  varying float vFar;
  ${LINES}

  void main() {
    vec2 px2 = fwidth(vGround);
    float px = max(px2.x, px2.y);
    float fade = 1.0 - smoothstep(22.0, 62.0, vFar);

    // Même trame que le fond des pages, posée au sol.
    vec2 cell = (fract(vGround / 1.75 + 0.5) - 0.5) * 1.75;
    float dots = stroke(length(cell), 0.075, px) * 0.42 * (1.0 - smoothstep(0.25, 0.8, px));
    float alpha = dots * uDots;

    if (uLane > 0.0) {
      float side = abs(abs(vGround.x) - 6.4);
      float lane = stroke(side, 0.09, px2.x);
      // Repères en travers, à chaque plot.
      float across = stroke(abs(fract(vGround.y / ${LANE.spacing.toFixed(1)}) - 0.5) * ${LANE.spacing.toFixed(1)}, 0.05, px2.y)
        * step(abs(vGround.x), 6.4) * step(5.5, abs(vGround.x));
      alpha = max(alpha, max(lane, across) * uLane * 0.85);
    }
    if (uWord > 0.0) {
      vec2 at = vec2(vGround.x / 11.4 + 0.5, (vGround.y - (${LANE.word.toFixed(1)})) / 22.8 + 0.5);
      if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) {
        alpha = max(alpha * 0.4, texture2D(uText, vec2(at.x, 1.0 - at.y)).a * uWord * 0.92);
      }
    }
    alpha *= fade;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uInk, alpha);
  }
`;

// Mot peint au sol, étiré en longueur comme sur une route pour se lire au ras du sol.
function paintWord(canvas, word) {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!word) return;
  const family = getComputedStyle(document.body).fontFamily;
  const size = 200;
  context.font = `800 ${size}px ${family}`;
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  const { width, actualBoundingBoxAscent: height } = context.measureText(word);
  const wide = (canvas.width * 0.96) / width;
  const tall = Math.min((canvas.height * 0.9) / height, wide * 5);
  context.setTransform(wide, 0, 0, tall, canvas.width / 2, canvas.height / 2 + (height * tall) / 2);
  context.fillText(word, 0, 0);
  context.setTransform(1, 0, 0, 1, 0, 0);
}

export function TrainingGround() {
  const mesh = useRef(null);
  const material = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const text = new CanvasTexture(canvas);
    text.colorSpace = NoColorSpace;
    text.anisotropy = 8;
    return new ShaderMaterial({
      ...base,
      fragmentShader: trainingFragment,
      uniforms: {
        uInk: shared.uInk,
        uDots: { value: 0 },
        uLane: { value: 0 },
        uWord: { value: 0 },
        uCentre: { value: new Vector2() },
        uText: { value: text },
      },
    });
  }, []);

  useEffect(() => {
    const text = material.uniforms.uText.value;
    let painted = null;
    const paint = () => {
      const word = (story.words.training ?? "").toUpperCase();
      if (word === painted) return;
      painted = word;
      document.fonts.ready.then(() => {
        paintWord(text.image, word);
        text.needsUpdate = true;
      });
    };
    paint();
    return subscribeStory(paint);
  }, [material]);

  useFrame(() => {
    const { pose } = frame;
    const shown = Boolean(pose) && pose.dots + pose.lane + pose.word > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    const { uniforms } = mesh.current.material;
    uniforms.uDots.value = pose.dots;
    uniforms.uLane.value = pose.lane;
    uniforms.uWord.value = pose.word;
    // Le sol suit la caméra : il paraît sans fin.
    mesh.current.position.set(0, 0, pose.tz);
  });

  return <mesh ref={mesh} geometry={plane} material={material} scale={[150, 1, 150]} renderOrder={1} />;
}

// --- Terrain : ses lignes se tracent depuis le rond central --------------------------------------

const pitchFragment = /* glsl */ `
  uniform vec3 uInk;
  uniform float uDraw, uAlpha, uPass, uTrace, uSpot;
  uniform vec2 uPoints[${PASSES.length}];
  varying vec2 vGround;
  varying float vFar;
  ${LINES}

  const float W = ${(PITCH.width / 2).toFixed(1)};
  const float L = ${(PITCH.length / 2).toFixed(1)};

  // Trait qui avance de a vers b entre deux moments du tracé.
  float line(vec2 p, vec2 a, vec2 b, float start, float end) {
    float t = clamp((uDraw - start) / (end - start), 0.0, 1.0);
    return t > 0.0 ? segment(p, a, mix(a, b, t)) : 1e3;
  }

  void main() {
    float px = max(fwidth(vGround.x), fwidth(vGround.y));
    vec2 p = vec2(vGround.x, vGround.y - ${PITCH.centre.toFixed(1)});
    // Le terrain est symétrique : un quart suffit.
    vec2 q = abs(p);

    float d = line(q, vec2(0.0), vec2(W, 0.0), 0.0, 0.3);
    d = min(d, line(q, vec2(W, 0.0), vec2(W, L), 0.24, 0.62));
    d = min(d, line(q, vec2(W, L), vec2(0.0, L), 0.56, 0.86));
    d = min(d, line(q, vec2(66.0, L), vec2(66.0, L - 54.0), 0.66, 0.8));
    d = min(d, line(q, vec2(66.0, L - 54.0), vec2(0.0, L - 54.0), 0.78, 0.95));
    d = min(d, line(q, vec2(30.0, L), vec2(30.0, L - 18.0), 0.76, 0.86));
    d = min(d, line(q, vec2(30.0, L - 18.0), vec2(0.0, L - 18.0), 0.84, 0.97));

    // Rond central : l'angle parcouru suit le tracé.
    float circle = clamp((uDraw - 0.08) / 0.4, 0.0, 1.0);
    if (atan(q.x, q.y) < circle * 1.6) d = min(d, abs(length(q) - 30.0));
    // Arc de la surface de réparation.
    vec2 spot = q - vec2(0.0, L - 36.0);
    if (q.y < L - 54.0 && uDraw > 0.9) d = min(d, abs(length(spot) - 30.0));
    float alpha = stroke(d, 0.34, px);

    // Points du terrain. Au ras du sol, celui du penalty s'efface sous le ballon.
    float dots = min(length(q), uDraw > 0.9 ? length(spot) : 1e3);
    alpha = max(alpha, stroke(max(dots - 1.1, 0.0), 0.1, px) * step(0.02, uDraw) * uSpot);

    // Chemin du ballon, en pointillé.
    if (uPass > 0.0 && uTrace > 0.0) {
      for (int i = 0; i < ${PASSES.length - 1}; i++) {
        vec2 a = uPoints[i], b = uPoints[i + 1];
        // Même allure que le ballon : lente au départ et à l'arrivée de chaque passe.
        float t = clamp(uPass * ${(PASSES.length - 1).toFixed(1)} - float(i), 0.0, 1.0);
        if (t <= 0.0) break;
        t = t * t * (3.0 - 2.0 * t);
        vec2 ab = b - a;
        float along = clamp(dot(vGround - a, ab) / dot(ab, ab), 0.0, t);
        float away = length(vGround - a - ab * along);
        float dash = step(0.42, fract(along * length(ab) / 9.0));
        alpha = max(alpha, stroke(away, 0.9, px) * dash * uTrace);
      }
    }

    alpha *= uAlpha;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uInk, alpha);
  }
`;

export function Pitch() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        ...base,
        fragmentShader: pitchFragment,
        uniforms: {
          uInk: shared.uInk,
          uDraw: { value: 0 },
          uAlpha: { value: 0 },
          uPass: { value: 0 },
          uSpot: { value: 0 },
          uTrace: { value: 0 },
          uPoints: { value: PASSES.map(([x, z]) => new Vector2(x, z)) },
        },
      }),
    [],
  );

  useFrame(() => {
    const { pose } = frame;
    const shown = Boolean(pose) && pose.field > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    const { uniforms } = mesh.current.material;
    uniforms.uAlpha.value = pose.field;
    uniforms.uDraw.value = pose.draw;
    uniforms.uPass.value = pose.pass;
    uniforms.uTrace.value = pose.trace;
    uniforms.uSpot.value = pose.spot;
  });

  return (
    <mesh
      ref={mesh}
      geometry={plane}
      material={material}
      position={[0, 0, PITCH.centre]}
      scale={[PITCH.width + 30, 1, PITCH.length + 30]}
      renderOrder={1}
    />
  );
}

// --- Ombre portée du ballon ----------------------------------------------------------------------

const shadowFragment = /* glsl */ `
  uniform float uAlpha;
  varying vec2 vAt;
  void main() {
    float d = length(vAt) * 2.0;
    float soft = exp(-d * d * 3.4) * 0.5;
    float core = exp(-d * d * 26.0) * 0.42;
    float alpha = (soft + core) * uAlpha * (1.0 - smoothstep(0.8, 1.0, d));
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(vec3(0.0), alpha);
  }
`;

export function BallShadow() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vAt;
          void main() {
            vAt = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: shadowFragment,
        transparent: true,
        depthWrite: false,
        uniforms: { uAlpha: { value: 0 } },
      }),
    [],
  );

  useFrame(() => {
    const { pose, ball } = frame;
    const shown = Boolean(pose) && pose.shadow > 0.004;
    mesh.current.visible = shown;
    if (!shown) return;
    // Plus le ballon monte, plus l'ombre s'étale et s'efface.
    const height = Math.max(0, ball.y - pose.size) / pose.size;
    const spread = pose.size * (4.6 + height * 1.1);
    mesh.current.position.set(ball.x + height * 0.25, 0.012 * pose.size, ball.z + height * 0.1);
    mesh.current.scale.set(spread, 1, spread);
    mesh.current.material.uniforms.uAlpha.value = pose.shadow / (1 + height * 0.7);
  });

  return <mesh ref={mesh} geometry={plane} material={material} renderOrder={2} />;
}
