"use client";

import { useEffect, useRef } from "react";
import { layOutAll, layOutRest } from "@/components/fx/first-paint";

// Une page peut les charger d'avance pour la suivante.
export const loadEffectsCode = () => import("@/components/fx/scroll-effects");

// Charge les animations de défilement une fois la page affichée. Renvoie de quoi tout remettre à
// plat : Next garde les pages quittées dans le document, elles ne doivent plus rien animer.
export function loadScrollEffects(root) {
  let stop = null;
  let cancelled = false;
  const start = async () => {
    // Les repères se calculent sur la page entière : elle doit être mise en page avant.
    const [{ mountScrollEffects }] = await Promise.all([loadEffectsCode(), layOutRest(root)]);
    if (!cancelled) stop = mountScrollEffects(root);
  };

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", start);
    layOutAll();
    stop?.();
  };
}

// Enveloppe d'une page dont les blocs s'animent au défilement.
export function ScrollScene({ className, children }) {
  const rootRef = useRef(null);
  useEffect(() => loadScrollEffects(rootRef.current), []);

  return (
    <div ref={rootRef} className={className}>
      {children}
    </div>
  );
}
