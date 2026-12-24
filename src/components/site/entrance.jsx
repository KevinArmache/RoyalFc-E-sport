"use client";

import { useEffect, useRef } from "react";
import { closeEntrance, followSeam, leanSeam, measureSeam, openEntrance, seam, SIDES } from "@/three/seam";
import { story } from "@/three/story";

// Part de l'écran gagnée par l'équipe survolée, et part à dépasser au doigt pour entrer.
const LEAN = 0.42;
const ENTER = 0.36;

// Écran partagé de la page d'entrée. La ligne s'écarte de l'équipe survolée, ou qui a le curseur du
// clavier, et suit le doigt sur un téléphone. Sans JavaScript, il reste deux grands liens.
export function Entrance({ children }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const root = rootRef.current;
    const panels = Object.fromEntries([...root.querySelectorAll("a[data-section]")].map((panel) => [panel.dataset.section, panel]));
    const themes = Object.entries(panels).map(([team, panel]) => [team, panel.dataset.theme]);
    const measure = () => measureSeam(root);

    measure();
    seam.papers = panels;
    const unfollow = followSeam(root);
    openEntrance();
    const observer = new ResizeObserver(measure);
    observer.observe(root);

    const sideOf = ({ target }) => SIDES[target.closest?.("a[data-section]")?.dataset.section] ?? 0;
    let drag = null;

    const events = {
      pointermove(event) {
        if (event.pointerType !== "touch") {
          story.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
          story.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
          leanSeam(sideOf(event) * LEAN);
        } else if (drag && event.isPrimary) {
          const { width, visible, portrait } = seam.view;
          const moved = portrait ? event.clientY - drag.y : event.clientX - drag.x;
          if (Math.abs(moved) > 12) drag.active = true;
          if (drag.active) leanSeam(Math.max(-0.9, Math.min(0.9, drag.at + (moved * 1.9) / (portrait ? visible : width))), true);
        }
      },
      pointerdown({ pointerType, clientX, clientY }) {
        if (pointerType === "touch") drag = { x: clientX, y: clientY, at: seam.at, active: false };
      },
      pointerup() {
        const chosen = Math.abs(seam.at) > ENTER && panels[seam.at > 0 ? "football" : "esport"];
        if (drag?.active) {
          leanSeam(0);
          if (chosen) chosen.click();
        }
        drag = null;
      },
      pointercancel() {
        if (drag?.active) leanSeam(0);
        drag = null;
      },
      pointerleave: () => leanSeam(0),
      focusin: (event) => event.target.matches(":focus-visible") && leanSeam(sideOf(event) * LEAN),
      focusout: () => leanSeam(0),
    };
    for (const [name, handler] of Object.entries(events)) root.addEventListener(name, handler);

    return () => {
      for (const [name, handler] of Object.entries(events)) root.removeEventListener(name, handler);
      observer.disconnect();
      unfollow();
      closeEntrance();
      seam.papers = { football: null, esport: null };
      // Next garde la page en mémoire : elle doit se rouvrir comme au premier jour.
      delete root.dataset.leaving;
      for (const [team, theme] of themes) panels[team].dataset.theme = theme;
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-entrance=""
      className="group/entrance relative h-dvh touch-pinch-zoom overflow-clip"
      suppressHydrationWarning
    >
      {children}
    </div>
  );
}
