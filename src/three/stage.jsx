"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { setConsoleFunction } from "three";
import { Director } from "./director";
import { Ball } from "./football/ball";
import { BallShadow, Pitch, TrainingGround } from "./football/ground";
import { Cones, Confetti, Crown, Goal, Team } from "./football/objects";
import { frame } from "./frame";
import { preloadModels } from "./models";
import { Overlay } from "./overlay";
import { locate, story, subscribeStory } from "./story";

const GL = { alpha: true, antialias: true, stencil: false, powerPreference: "high-performance" };
const LOWEST_DPR = 0.8;

preloadModels(["ball", "crown", "goal", "net", "cone"], ["white", "black"], ["chrome"]);

// React Three Fiber utilise encore THREE.Clock, que three annonce comme dépassé : ce message ne
// demande rien au site. Les autres passent.
setConsoleFunction((type, message, ...details) => {
  if (!String(message).startsWith("THREE.Clock")) console[type](message, ...details);
});

// Prépare tout avant la première image : les shaders se compilent en parallèle, puis les textures
// partent une par une vers la carte graphique. Sans cela, le défilement accroche chaque fois qu'un
// chapitre fait apparaître un nouvel objet.
function Warmup({ onWarm }) {
  const get = useThree((state) => state.get);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const { gl, scene, camera } = get();
      await gl.compileAsync(scene, camera);
      const textures = new Set();
      scene.traverse(({ material }) => {
        for (const { value } of Object.values(material?.uniforms ?? {})) if (value?.isTexture) textures.add(value);
      });
      for (const texture of textures) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (cancelled) return;
        gl.initTexture(texture);
      }
      onWarm();
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [get, onWarm]);

  return null;
}

// Prévient quand le ballon est vraiment à l'écran : les images fixes peuvent alors s'effacer.
function Ready({ onReady }) {
  const frames = useRef(0);
  useFrame(() => {
    if (!frame.pose) return;
    frames.current += 1;
    if (frames.current === 3) onReady();
  });
  return null;
}

// Un seul canvas pour tout le site, posé au-dessus du fond et sous les textes. Il reste en place
// d'une page à l'autre et s'arrête dès qu'aucun chapitre n'est visible.
export default function Stage({ onReady, onLost }) {
  const [awake, setAwake] = useState(true);
  const [warm, setWarm] = useState(false);
  const [highest] = useState(() => Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.6 : 2));
  const [dpr, setDpr] = useState(highest);

  const handleWarm = useCallback(() => setWarm(true), []);

  useEffect(() => {
    const check = () => setAwake(locate(story.chapters, window.scrollY, story.visible || window.innerHeight) !== null);
    check();
    window.addEventListener("scroll", check, { passive: true });
    const unsubscribe = subscribeStory(check);
    return () => {
      window.removeEventListener("scroll", check);
      unsubscribe();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-stage-canvas=""
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh"
      style={{ visibility: awake ? "visible" : "hidden" }}
    >
      <Canvas
        flat
        gl={GL}
        dpr={dpr}
        frameloop={awake && warm ? "always" : "never"}
        resize={{ scroll: false }}
        style={{ pointerEvents: "none" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          // Ces contrôles attendent la carte graphique : utiles seulement pour écrire les shaders.
          gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });
        }}
      >
        <Director />
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDpr((value) => Math.max(LOWEST_DPR, value - 0.3))}
          onIncline={() => setDpr((value) => Math.min(highest, value + 0.2))}
          onFallback={() => setDpr(Math.min(1, highest))}
        />
        <TrainingGround />
        <Pitch />
        <BallShadow />
        <Team />
        <Overlay />
        <Suspense fallback={null}>
          <Ball />
          <Cones />
          <Goal />
          <Crown />
          <Confetti />
          <Warmup onWarm={handleWarm} />
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
