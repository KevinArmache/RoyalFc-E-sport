import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { frame, shared } from "./frame";

// Effets dessinés à plat sur tout l'écran : onde de choc, traits de vitesse, rond d'encre qui envahit
// la page, et portail de papier qui s'ouvre sur la suite. Pour l'e-sport, l'accent remplace l'encre.

const triangle = new BufferGeometry();
triangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

const fragmentShader = /* glsl */ `
  uniform vec2 uSize, uCentre;
  uniform vec3 uInk, uPaper, uAccent;
  uniform float uTime, uFlash, uShock, uShockSize, uStreaks, uInverted, uTinted, uPortal;

  float hash(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }

  void main() {
    // Pixels CSS, origine en haut à gauche, comme la page.
    vec2 at = gl_FragCoord.xy / uSize.y;
    vec2 gap = at - uCentre;
    float d = length(gap);
    float px = 1.4 / uSize.y;
    float alpha = 0.0;

    if (uShock > 0.0 && uShock < 1.0) {
      float ease = 1.0 - pow(1.0 - uShock, 3.0);
      float radius = uShockSize * (1.0 + ease * 3.2);
      float width = 0.012 * (1.0 - uShock) + px;
      alpha = (1.0 - smoothstep(width - px, width + px, abs(d - radius))) * (1.0 - uShock);
    }

    if (uStreaks > 0.0) {
      // Rayons fins autour du point de fuite, redessinés dix-huit fois par seconde.
      float angle = atan(gap.y, gap.x) / 6.28318 * 150.0;
      float ray = floor(angle);
      float beat = floor(uTime * 18.0);
      float seed = hash(ray + beat * 7.0);
      float thin = 1.0 - smoothstep(0.1, 0.3, abs(fract(angle) - 0.5));
      float from = 0.32 + 0.42 * hash(ray * 3.1 + beat);
      alpha = max(alpha, step(0.72, seed) * thin * smoothstep(from, from + 0.2, d) * uStreaks * 0.8);
    }

    vec3 color = mix(mix(uInk, uPaper, uInverted), uAccent, uTinted);
    float whole = length(vec2(uSize.x / uSize.y, 1.0)) + 0.1;
    if (uFlash > 0.0) {
      float reach = uFlash * whole;
      float disc = 1.0 - smoothstep(reach - px, reach + px, d);
      color = mix(color, mix(uInk, uAccent, uTinted), disc);
      alpha = max(alpha * (1.0 - disc), disc);
    }
    if (uPortal > 0.0) {
      float reach = uPortal * whole;
      float disc = 1.0 - smoothstep(reach - px, reach + px, d);
      // Bord lumineux, plus fin à mesure que le portail s'ouvre.
      float glow = exp(-max(d - reach, 0.0) * mix(26.0, 9.0, uPortal)) * (1.0 - uPortal);
      color = mix(uAccent, uPaper, disc);
      alpha = max(max(alpha, glow) * (1.0 - disc), disc);
    }
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

const point = new Vector3();

export function Overlay() {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: shared.uTime,
          uInk: shared.uInk,
          uPaper: shared.uPaper,
          uAccent: shared.uAccent,
          uSize: { value: new Vector2(1, 1) },
          uCentre: { value: new Vector2() },
          uFlash: { value: 0 },
          uShock: { value: 0 },
          uShockSize: { value: 0.1 },
          uStreaks: { value: 0 },
          uInverted: { value: 0 },
          uTinted: { value: 0 },
          uPortal: { value: 0 },
        },
      }),
    [],
  );

  useFrame(({ gl, camera }) => {
    const { pose, focus, team } = frame;
    const portal = pose?.portal ?? 0;
    const shown = Boolean(pose) && (pose.flash > 0 || portal > 0 || pose.streaks > 0.01 || (pose.shock > 0 && pose.shock < 1));
    mesh.current.visible = shown;
    if (!shown) return;
    const { uniforms } = mesh.current.material;
    gl.getDrawingBufferSize(uniforms.uSize.value);
    const { x, y } = uniforms.uSize.value;
    point.copy(focus).project(camera);
    uniforms.uCentre.value.set(((point.x + 1) / 2) * (x / y), (point.y + 1) / 2);
    uniforms.uFlash.value = pose.flash;
    uniforms.uShock.value = pose.shock;
    uniforms.uShockSize.value = frame.radius;
    uniforms.uStreaks.value = pose.streaks;
    uniforms.uInverted.value = pose.inverted ?? 0;
    uniforms.uTinted.value = team === "esport" ? 1 : 0;
    uniforms.uPortal.value = portal;
  });

  return <mesh ref={mesh} geometry={triangle} material={material} frustumCulled={false} renderOrder={10} />;
}
