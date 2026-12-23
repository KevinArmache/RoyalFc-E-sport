"use client";

import { useRef } from "react";
import { pokeBall } from "@/three/story";
import { cn } from "@/lib/utils";

// Rebond de l'image fixe, quand la scène 3D n'est pas là pour le faire.
const BOUNCE = [{ translate: "0 0" }, { translate: "0 -22%" }, { translate: "0 0" }, { translate: "0 -7%" }, { translate: "0 0" }];

// Place du ballon en haut de la page. La scène 3D s'aligne sur ce cadre, et l'image fixe (children)
// y reste tant que la 3D n'est pas là. Appuyer fait rebondir le ballon, glisser le fait tourner.
export function BallToy({ className, children }) {
  const drag = useRef(null);

  return (
    <div className={cn("grid h-full min-h-0 place-items-center [container-type:size]", className)}>
      <button
        type="button"
        data-ball-anchor=""
        aria-label="Faire rebondir le ballon"
        className="relative z-20 aspect-square w-[min(100cqw,100cqh)] max-w-[44rem] cursor-grab touch-pan-y rounded-full select-none active:cursor-grabbing"
        onClick={({ currentTarget }) => {
          if (drag.current?.moved) return;
          pokeBall({ gesture: "bounce" });
          const { stage } = document.documentElement.dataset;
          if (stage === "on" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          currentTarget.firstElementChild?.animate(BOUNCE, { duration: 900, easing: "ease-in-out" });
        }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, moved: false };
        }}
        onPointerMove={(event) => {
          if (!drag.current || event.buttons === 0) return;
          const dx = event.clientX - drag.current.x;
          if (Math.abs(dx) < 3) return;
          drag.current = { x: event.clientX, moved: true };
          pokeBall({ gesture: "spin", dx });
        }}
      >
        {children}
      </button>
    </div>
  );
}
