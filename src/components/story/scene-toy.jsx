"use client";

import { useRef } from "react";
import { clsx } from "clsx";
import { pokeScene } from "@/three/story";

// Mouvement de l'image fixe quand on appuie, si la scène 3D n'est pas là pour le faire : le ballon
// rebondit, la manette vibre.
const TOYS = {
  football: {
    label: "Faire rebondir le ballon",
    shape: "rounded-full",
    keyframes: [{ translate: "0 0" }, { translate: "0 -22%" }, { translate: "0 0" }, { translate: "0 -7%" }, { translate: "0 0" }],
    timing: { duration: 900, easing: "ease-in-out" },
  },
  esport: {
    label: "Appuyer sur une touche de la manette",
    shape: "rounded-[30%]",
    keyframes: [0, -1.6, 1.4, -1.1, 0.8, -0.4, 0].map((x, i) => ({ translate: `${x}% ${i % 2 ? 0.6 : 0}%`, rotate: `${x * 0.5}deg` })),
    timing: { duration: 420, easing: "linear" },
  },
};

// Place du ballon ou de la manette en haut de la page. La scène 3D s'aligne sur ce cadre, et l'image
// fixe (children) y reste tant que la 3D n'est pas là. On appuie dessus, ou on la fait tourner en
// glissant. Devant la scène (z-10), derrière le texte (z-20).
export function SceneToy({ team, className, children }) {
  const drag = useRef(null);
  const { label, shape, keyframes, timing } = TOYS[team];

  return (
    <div className={clsx("grid h-full min-h-0 place-items-center [container-type:size]", className)}>
      <button
        type="button"
        data-scene-anchor=""
        aria-label={label}
        className={clsx(
          "relative z-15 aspect-square w-[min(100%,42svh)] max-w-[44rem] supports-[width:1cqw]:w-[min(100cqw,100cqh)] cursor-grab touch-pan-y select-none active:cursor-grabbing",
          shape,
        )}
        onClick={({ currentTarget }) => {
          if (drag.current?.moved) return;
          pokeScene({ gesture: "press" });
          const { stage } = document.documentElement.dataset;
          if (stage === "on" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          currentTarget.firstElementChild?.animate(keyframes, timing);
        }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, moved: false };
        }}
        onPointerMove={(event) => {
          if (!drag.current || event.buttons === 0) return;
          const dx = event.clientX - drag.current.x;
          if (Math.abs(dx) < 3) return;
          drag.current = { x: event.clientX, moved: true };
          pokeScene({ gesture: "spin", dx });
        }}
      >
        {children}
      </button>
    </div>
  );
}
