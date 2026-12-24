"use client";

import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { loadScene } from "@/three/scenes";
import { castOf, seam } from "@/three/seam";
import { story, subscribeStory } from "@/three/story";

// Scène 3D : environ 200 Ko de code, chargés seulement après la page, si l'appareil s'y prête et si la
// page montre un objet. Sinon les images fixes restent en place.
const Stage = lazy(() => import("@/three/stage"));

// Un téléphone à court de mémoire coupe la carte graphique : la 3D repart deux fois, puis les images
// fixes restent. Insister ferait fermer la page par le navigateur.
const MAX_LOSSES = 2;

const GL = {
  alpha: true,
  antialias: true,
  stencil: false,
  powerPreference: "high-performance",
  // Refusé quand le navigateur dessinerait sans carte graphique : ce serait trop lent.
  failIfMajorPerformanceCaveat: true,
};

// Canvas relié à la carte graphique, ou rien si l'appareil ne s'y prête pas. La scène reprend celui du
// test : ouvrir deux fois cet accès retarderait son arrivée.
function openCanvas() {
  const { connection, deviceMemory } = navigator;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return null;
  if (deviceMemory && deviceMemory < 2) return null;
  // WebAssembly décompresse les modèles. Quelques navigateurs bridés ne l'ont pas.
  if (!window.WebAssembly) return null;
  try {
    const canvas = document.createElement("canvas");
    return canvas.getContext("webgl2", GL) && canvas;
  } catch {
    return null;
  }
}

const mark = (state) => {
  document.documentElement.dataset.stage = state;
};
const markReady = () => mark("on");
const markWait = () => mark("wait");

// Réseau coupé pendant le chargement d'un modèle, carte graphique capricieuse : la 3D s'efface, et la
// page garde ses images fixes au lieu d'afficher une erreur.
class StageBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StageLoader() {
  // Celui de la scène en cours.
  const [canvas, setCanvas] = useState(null);
  const losses = useRef(0);

  // Panne définitive jusqu'au prochain chargement de la page.
  const handleFail = () => {
    losses.current = Infinity;
    mark("off");
  };

  // broken : coupée par l'appareil, et non rendue parce que la scène quitte la page.
  const handleLost = (broken) => {
    if (broken) losses.current += 1;
    mark("off");
    setCanvas(null);
  };

  useEffect(() => {
    if (canvas || losses.current > MAX_LOSSES) return;
    const next = openCanvas();
    if (!next) {
      mark("off");
      return;
    }
    markWait();

    let idle = 0;
    const start = () => {
      if (idle || (story.chapters.length === 0 && !seam.entrance) || document.readyState !== "complete") return;
      const run = () => {
        // En même temps que le canvas, sans attendre qu'il la demande. Un échec sera signalé par lui.
        for (const team of castOf().split(" ")) loadScene[team]().catch(() => {});
        setCanvas(next);
      };
      // Safari n'a pas requestIdleCallback.
      idle = window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(run, 200);
    };
    start();
    window.addEventListener("load", start);
    const unsubscribe = subscribeStory(start);
    return () => {
      window.removeEventListener("load", start);
      unsubscribe();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [canvas]);

  if (!canvas) return null;
  return (
    <StageBoundary onFail={handleFail}>
      <Suspense fallback={null}>
        <Stage canvas={canvas} onReady={markReady} onWait={markWait} onLost={handleLost} />
      </Suspense>
    </StageBoundary>
  );
}
