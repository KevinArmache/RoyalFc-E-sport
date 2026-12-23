"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { setConsoleFunction } from "three";
import { Director } from "./director";
import { frame } from "./frame";
import { Overlay } from "./overlay";
import { loadScene } from "./scenes";
import { locate, story, subscribeStory } from "./story";

const GL = { alpha: true, antialias: true, stencil: false, powerPreference: "high-performance" };
const LOWEST_DPR = 0.8;

const SCENES = Object.fromEntries(Object.entries(loadScene).map(([team, load]) => [team, lazy(load)]));

// React Three Fiber utilise encore THREE.Clock, que three annonce comme dépassé : ce message ne
// demande rien au site. Les autres passent.
setConsoleFunction((type, message, ...details) => {
  if (!String(message).startsWith("THREE.Clock")) console[type](message, ...details);
});

// Prépare toute une scène avant sa première image : les shaders se compilent en parallèle, puis les
// textures partent une par une vers la carte graphique. Sans cela, le défilement accroche chaque fois
// qu'un chapitre fait apparaître un nouvel objet.
function Warmup({ team, onWarm }) {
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
      onWarm(team);
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [get, onWarm, team]);

  return null;
}

// Prévient quand l'objet d'une équipe est vraiment à l'écran : les images fixes peuvent alors
// s'effacer.
function Ready({ onReady }) {
  const seen = useRef({ team: null, frames: 0 });
  useFrame(() => {
    if (!frame.pose) return;
    const state = seen.current;
    if (state.team !== frame.team) {
      state.team = frame.team;
      state.frames = 0;
    }
    state.frames += 1;
    if (state.frames === 3) onReady();
  });
  return null;
}

// Un seul canvas pour tout le site, posé au-dessus du fond et sous les textes. Il reste en place
// d'une page à l'autre et s'arrête dès qu'aucun chapitre n'est visible. onWait : l'équipe affichée
// change et sa scène n'est pas encore prête, les images fixes doivent revenir.
export default function Stage({ onReady, onWait, onLost }) {
  const [awake, setAwake] = useState(true);
  const [team, setTeam] = useState(() => story.team);
  // Équipes déjà visitées : leur scène reste en mémoire, cachée, pour revenir sans attendre.
  const [teams, setTeams] = useState(() => [story.team]);
  const [warm, setWarm] = useState([]);
  const [highest] = useState(() => Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.6 : 2));
  const [dpr, setDpr] = useState(highest);
  const running = awake && warm.includes(team);

  const handleWarm = useCallback((ready) => setWarm((list) => [...list, ready]), []);

  useEffect(() => {
    const check = () => setAwake(locate(story.chapters, window.scrollY, story.visible || window.innerHeight) !== null);
    const update = () => {
      check();
      if (!story.team) return;
      setTeam(story.team);
      setTeams((list) => (list.includes(story.team) ? list : [...list, story.team]));
    };
    update();
    window.addEventListener("scroll", check, { passive: true });
    const unsubscribe = subscribeStory(update);
    return () => {
      window.removeEventListener("scroll", check);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!warm.includes(team)) onWait();
  }, [team, warm, onWait]);

  return (
    <div
      aria-hidden="true"
      data-stage-canvas=""
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh"
      style={{ visibility: running ? "visible" : "hidden" }}
    >
      <Canvas
        flat
        gl={GL}
        dpr={dpr}
        frameloop={running ? "always" : "never"}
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
        <Overlay />
        {teams.map((id) => {
          const Scene = SCENES[id];
          return (
            <Suspense key={id} fallback={null}>
              <Scene />
              <Warmup team={id} onWarm={handleWarm} />
            </Suspense>
          );
        })}
        <Ready onReady={onReady} />
      </Canvas>
    </div>
  );
}
