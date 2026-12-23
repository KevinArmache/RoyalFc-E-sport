"use client";

import { useEffect, useRef } from "react";

// L'en-tête s'efface quand on descend, revient dès que l'on remonte, et prend les couleurs du bloc
// inversé qui passe dessous. Il porte ses états en attributs : React ne redessine rien.
export function HeaderMotion() {
  const markRef = useRef(null);

  useEffect(() => {
    const header = markRef.current.closest("header");
    // Liste vivante : les blocs des pages suivantes y entrent d'eux-mêmes.
    const zones = document.getElementsByClassName("fx-invert");
    let turn = window.scrollY;
    let hidden = false;
    let frame = 0;

    function update() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const height = header.offsetHeight;
      if (y < height) {
        hidden = false;
        turn = y;
      } else if (hidden) {
        // turn : point extrême atteint depuis le dernier changement de sens.
        turn = Math.max(turn, y);
        if (turn - y > 6) {
          hidden = false;
          turn = y;
        }
      } else {
        turn = Math.min(turn, y);
        if (y - turn > 24) {
          hidden = true;
          turn = y;
        }
      }
      header.toggleAttribute("data-hidden", hidden);

      let inverted = false;
      for (const zone of zones) {
        if (zone === header) continue;
        const { top, bottom } = zone.getBoundingClientRect();
        if (top <= height / 2 && bottom > height / 2) inverted = true;
      }
      header.classList.toggle("fx-invert", inverted);
    }

    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <span ref={markRef} hidden />;
}
