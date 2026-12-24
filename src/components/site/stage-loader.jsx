"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";
import { loadScene } from "@/three/scenes";
import { castOf, seam } from "@/three/seam";
import { story, subscribeStory } from "@/three/story";

// Scène 3D : environ 300 Ko de code, chargés seulement après la page, si l'appareil s'y prête et si la
// page montre un objet. Sinon les images fixes restent en place.
const Stage = dynamic(() => import("@/three/stage"), { ssr: false });

function canRender3D() {
  const { connection, deviceMemory } = navigator;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return false;
  if (deviceMemory && deviceMemory < 2) return false;
  try {
    // Refusé quand le navigateur dessinerait sans carte graphique : ce serait trop lent.
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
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
    mark("off");
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function StageLoader() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (show) return;
    if (!canRender3D()) {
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
        setShow(true);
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
  }, [show]);

  if (!show) return null;
  return (
    <StageBoundary>
      <Stage
        onReady={markReady}
        onWait={markWait}
        onLost={() => {
          mark("off");
          setShow(false);
        }}
      />
    </StageBoundary>
  );
}
