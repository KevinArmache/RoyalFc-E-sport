import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, InstancedBufferAttribute, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { frames, paints, poseOf, uTime } from "./frame";

const confettiVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uProgress;
  uniform vec3 uFrom;
  varying float vShade, vLife;
  void main() {
    // Gerbe vers le haut, puis chute lente en tournoyant.
    float t = uProgress * (2.6 + aSeed.w * 1.4);
    float angle = aSeed.x * 6.28318;
    float speed = 1.4 + aSeed.y * 3.4;
    vec3 p = uFrom;
    float drag = (1.0 - exp(-t * 1.5)) / 1.5;
    p.x += cos(angle) * speed * drag * 1.8 + sin(uTime * 0.9 + aSeed.z * 20.0) * 0.18 * t;
    p.z += sin(angle) * speed * drag;
    p.y += (1.2 + aSeed.z * 3.4) * drag * 1.5 - 0.42 * t * t;
    float spin = uTime * (1.4 + aSeed.y * 2.6) + aSeed.x * 40.0 + t * 5.0;
    vec3 local = vec3(position.x * 0.075, position.y * 0.13 * cos(spin), position.y * 0.13 * sin(spin));
    float roll = aSeed.z * 6.28 + spin * 0.4;
    local.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * local.xy;
    vShade = 0.62 + 0.38 * abs(cos(spin));
    vLife = smoothstep(0.0, 0.05, uProgress) * (1.0 - smoothstep(0.86, 1.0, uProgress));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + local, 1.0);
  }
`;

const confettiFragment = /* glsl */ `
  uniform vec3 uBack, uFront;
  varying float vShade, vLife;
  void main() {
    if (vLife < 0.01) discard;
    gl_FragColor = vec4(mix(uBack, uFront, vShade * vShade), vLife);
  }
`;

const flake = new PlaneGeometry(1, 1);

// team : équipe dont la pose règle la gerbe. height : hauteur du départ au-dessus de l'objet. L'envers
// et l'endroit prennent deux couleurs de la page : encre et papier sur le fond inversé du football,
// encre et accent pour l'e-sport.
export function Confetti({ team, height, front = "uPaper", count = 190 }) {
  const mesh = useRef(null);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: confettiVertex,
        fragmentShader: confettiFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uTime,
          uBack: paints[team].uInk,
          uFront: paints[team][front],
          uProgress: { value: 0 },
          uFrom: { value: new Vector3() },
        },
      }),
    [team, front],
  );

  useLayoutEffect(() => {
    const seeds = new Float32Array(count * 4);
    let state = 77;
    for (let i = 0; i < seeds.length; i += 1) {
      state = (state * 16807) % 2147483647;
      seeds[i] = state / 2147483647;
    }
    mesh.current.geometry.setAttribute("aSeed", new InstancedBufferAttribute(seeds, 4));
  }, [count]);

  useFrame(() => {
    const pose = poseOf(team);
    const { ball } = frames[team];
    const shown = Boolean(pose) && pose.confetti > 0.001 && pose.confetti < 0.999;
    mesh.current.visible = shown;
    if (!shown) return;
    mesh.current.material.uniforms.uProgress.value = pose.confetti;
    mesh.current.material.uniforms.uFrom.value.set(ball.x, ball.y + height, ball.z);
  });

  return <instancedMesh ref={mesh} args={[flake, material, count]} frustumCulled={false} renderOrder={5} />;
}
