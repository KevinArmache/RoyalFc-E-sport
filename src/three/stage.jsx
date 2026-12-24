"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { setConsoleFunction } from "three";
import { loadEffectsCode } from "@/components/fx/scroll-scene";
import { Canvas } from "./canvas";
import { Director, Painter } from "./director";
import { frames, TEAMS } from "./frame";
import { loadScene } from "./scenes";
import { castOf, isShared, seam } from "./seam";
import { locate, story, subscribeStory } from "./story";

const LOWEST_DPR = 0.8;

const SCENES = Object.fromEntries(Object.entries(loadScene).map(([team, load]) => [team, lazy(load)]));

// React Three Fiber utilise encore THREE.Clock, que three annonce comme dépassé : ce message ne
// demande rien au site. Les autres passent.
setConsoleFunction((type, message, ...details) => {
  if (!String(message).startsWith("THREE.Clock")) console[type](message, ...details);
});

// Prépare toute une scène avant sa première image : les shaders se compilent en parallèle, puis les
// textures partent une par une vers la carte graphique. Sans cela, le défilement accroche chaque fois
// qu'un chapitre fait apparaître un nouvel objet. Un shader refusé par l'appareil laisserait un objet
// invisible : la 3D est alors abandonnée.
function Warmup({ team, onWarm }) {
  const get = useThree((state) => state.get);
  const [error, setError] = useState(null);
  if (error) throw error;

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const { gl, scene, camera } = get();
      await gl.compileAsync(scene, camera);
      const context = gl.getContext();
      const refused = gl.info.programs.some(({ program }) => !context.getProgramParameter(program, context.LINK_STATUS));
      if (refused && !context.isContextLost()) throw new Error("Shader refusé par la carte graphique");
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
    run().catch((reason) => !cancelled && setError(reason));
    return () => {
      cancelled = true;
    };
  }, [get, onWarm, team]);

  return null;
}

// Prévient quand les objets attendus sont vraiment à l'écran : les images fixes peuvent alors
// s'effacer.
function Ready({ cast, onReady }) {
  const seen = useRef({ cast: null, count: 0 });
  useFrame(() => {
    const state = seen.current;
    if (state.cast !== cast) Object.assign(state, { cast, count: 0 });
    if (!cast.split(" ").every((team) => frames[team].pose)) return;
    state.count += 1;
    if (state.count === 3) onReady();
  });
  return null;
}

// La suite se prépare quand le visiteur ne fait pas défiler la page, si le réseau est rapide : la scène
// de l'autre équipe, et les animations de défilement si l'on est encore sur la page d'entrée.
function usePreload(ready, load) {
  useEffect(() => {
    if (!ready || !/4g/.test(navigator.connection?.effectiveType ?? "4g")) return undefined;
    let y = null;
    const timer = setInterval(() => {
      if (y === window.scrollY) {
        clearInterval(timer);
        load();
      }
      y = window.scrollY;
    }, 1500);
    return () => clearInterval(timer);
  }, [ready, load]);
}

// Un seul canvas pour tout le site, posé au-dessus du fond et sous les textes, et au-dessus de tout
// pendant le passage d'une équipe à l'autre. Il reste en place d'une page à l'autre et s'arrête dès
// qu'aucun chapitre n'est visible. onWait : la page montre une équipe dont la scène n'est pas encore
// prête, les images fixes doivent revenir.
export default function Stage({ canvas, onReady, onWait, onLost }) {
  const [awake, setAwake] = useState(true);
  // Équipes que montre la page, séparées par une espace : une, ou les deux sur la page d'entrée.
  const [cast, setCast] = useState(castOf);
  // Scènes chargées. Elles restent en mémoire, cachées, pour revenir sans attendre.
  const [teams, setTeams] = useState(() => castOf().split(" "));
  const [warm, setWarm] = useState([]);
  const groups = useRef({});
  const [highest] = useState(() => Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.6 : 2));
  const [dpr, setDpr] = useState(highest);
  const ready = cast.split(" ").every((team) => warm.includes(team));
  const running = awake && ready;

  // Quand ce canvas quitte la page, React Three Fiber coupe lui-même la carte graphique.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback((wanted) => setTeams((list) => (wanted.every((team) => list.includes(team)) ? list : [...new Set([...list, ...wanted])])), []);
  const prepare = useCallback(() => {
    load(TEAMS);
    loadEffectsCode().catch(() => {});
  }, [load]);
  usePreload(ready, prepare);

  const handleWarm = useCallback((team) => setWarm((list) => [...list, team]), []);

  // Liste lue hors de React, par la scène et par le passage d'une équipe à l'autre. Next peut cacher la
  // page puis la rouvrir : la liste s'en va et revient avec elle.
  useEffect(() => {
    for (const team of warm) seam.ready[team] = true;
    return () => {
      seam.ready = { football: false, esport: false };
    };
  }, [warm]);

  useEffect(() => {
    const check = () => setAwake(isShared() || locate(story.chapters, window.scrollY, story.visible || window.innerHeight) !== null);
    const update = () => {
      check();
      if (seam.next) load([seam.next]);
      const next = castOf();
      if (!next) return;
      setCast(next);
      load(next.split(" "));
    };
    update();
    window.addEventListener("scroll", check, { passive: true });
    const unsubscribe = subscribeStory(update);
    return () => {
      window.removeEventListener("scroll", check);
      unsubscribe();
    };
  }, [load]);

  useEffect(() => {
    if (!ready) onWait();
  }, [cast, ready, onWait]);

  return (
    <div
      aria-hidden="true"
      data-stage-canvas=""
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-lvh in-data-crossing:z-[61]"
      style={{ visibility: running ? "visible" : "hidden" }}
    >
      <Canvas
        canvas={canvas}
        flat
        dpr={dpr}
        frameloop={running ? "always" : "never"}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          // Ces contrôles attendent la carte graphique : utiles seulement pour écrire les shaders.
          gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          gl.domElement.addEventListener("webglcontextlost", () => onLost(mounted.current), { once: true });
        }}
      >
        <Director />
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDpr((value) => Math.max(LOWEST_DPR, value - 0.3))}
          onIncline={() => setDpr((value) => Math.min(highest, value + 0.2))}
          onFallback={() => setDpr(Math.min(1, highest))}
        />
        {teams.map((id) => {
          const Scene = SCENES[id];
          return (
            <Suspense key={id} fallback={null}>
              <group ref={(group) => { groups.current[id] = group; }}>
                <Scene />
              </group>
              <Warmup team={id} onWarm={handleWarm} />
            </Suspense>
          );
        })}
        <Ready cast={cast} onReady={onReady} />
        <Painter groups={groups} />
      </Canvas>
    </div>
  );
}
