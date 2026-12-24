"use client";

import { useEffect } from "react";
import { layOutAll } from "@/components/fx/first-paint";

// Pilote les effets déclarés en attributs dans le HTML serveur : data-reveal (apparition au
// défilement), data-spotlight (halo sous le pointeur) et data-magnetic (bouton attiré).
// Une seule instance dans la mise en page racine, aucun composant client par élément.
export function FxRuntime() {
  useEffect(() => {
    window.__fxReady = true;
    const root = document.documentElement;
    root.classList.add("fx");
    // Une page qui raconte une histoire s'en charge elle-même, une fois chargée (scroll-scene.jsx).
    if (!document.querySelector("[data-chapter]")) layOutAll();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // --- Apparition au défilement ---------------------------------------------
    const seen = new WeakSet();

    const revealObserver = new IntersectionObserver(
      (entries) => {
        let index = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target;
          // Les éléments qui entrent ensemble apparaissent en cascade.
          const extra = Number.parseInt(element.dataset.revealDelay ?? "0", 10);
          element.style.setProperty("--reveal-delay", `${Math.min(index * 90, 450) + extra}ms`);
          element.setAttribute("data-revealed", "");
          revealObserver.unobserve(element);
          index += 1;
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    function scan() {
      for (const element of document.querySelectorAll("[data-reveal]:not([data-revealed])")) {
        if (seen.has(element)) continue;
        seen.add(element);
        revealObserver.observe(element);
      }
    }

    let scanFrame = 0;
    const mutationObserver = new MutationObserver(() => {
      cancelAnimationFrame(scanFrame);
      scanFrame = requestAnimationFrame(scan);
    });

    scan();
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    // --- Halo et aimant ---------------------------------------------------------
    let magnet = null;
    let pointerFrame = 0;
    let lastEvent = null;

    function setSpot(element, event) {
      const rect = element.getBoundingClientRect();
      element.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      element.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }

    function resetMagnet() {
      if (!magnet) return;
      magnet.style.setProperty("--tx", "0px");
      magnet.style.setProperty("--ty", "0px");
      magnet = null;
    }

    function processPointer() {
      pointerFrame = 0;
      const event = lastEvent;
      if (!event || !(event.target instanceof Element)) return;

      const spot = event.target.closest("[data-spotlight]");
      if (spot) setSpot(spot, event);

      if (reducedMotion || !finePointer) return;

      const magnetTarget = event.target.closest("[data-magnetic]");
      if (magnetTarget !== magnet) resetMagnet();
      if (magnetTarget) {
        const rect = magnetTarget.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        magnetTarget.style.setProperty("--tx", `${(dx * 0.22).toFixed(1)}px`);
        magnetTarget.style.setProperty("--ty", `${(dy * 0.3).toFixed(1)}px`);
        magnet = magnetTarget;
      }
    }

    function onPointerMove(event) {
      lastEvent = event;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(processPointer);
    }

    // Au doigt, un appui allume brièvement le halo à l'endroit touché.
    function onPointerDown(event) {
      if (!(event.target instanceof Element)) return;
      const spot = event.target.closest("[data-spotlight]");
      if (!spot) return;
      setSpot(spot, event);
      spot.setAttribute("data-spot", "");
      window.setTimeout(() => spot.removeAttribute("data-spot"), 650);
    }

    // Un écouteur touchstart est nécessaire pour que :active fonctionne sur iOS.
    const noop = () => {};

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    root.addEventListener("pointerleave", resetMagnet);
    document.addEventListener("touchstart", noop, { passive: true });

    return () => {
      revealObserver.disconnect();
      mutationObserver.disconnect();
      cancelAnimationFrame(scanFrame);
      cancelAnimationFrame(pointerFrame);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointerleave", resetMagnet);
      document.removeEventListener("touchstart", noop);
    };
  }, []);

  return null;
}
