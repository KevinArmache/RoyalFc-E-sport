"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

// Une seule horloge pour tous les comptes à rebours de la page.
const listeners = new Set();
let now = 0;
let timer = null;

function listen(listener) {
  listeners.add(listener);
  timer ??= setInterval(() => {
    now = Date.now();
    listeners.forEach((notify) => notify());
  }, 1000);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    timer = null;
  };
}

const read = () => {
  // Première lecture, ou page restée en veille : l'heure affichée serait dépassée.
  if (Math.abs(Date.now() - now) > 1500) now = Date.now();
  return now;
};

// Nom, durée en secondes, et valeur à laquelle l'unité repart de zéro.
const UNITS = [["jours", 86_400, Infinity], ["heures", 3_600, 24], ["min", 60, 60], ["s", 1, 60]];

// Temps restant avant une date. Côté serveur, des tirets gardent la place : l'heure du visiteur
// n'est connue que dans son navigateur.
export function Countdown({ target }) {
  const boxRef = useRef(null);
  // Les chiffres ne tournent que lorsqu'on les voit.
  const subscribe = useCallback((notify) => {
    let stop = null;
    const seen = new IntersectionObserver(([{ isIntersecting }]) => {
      stop?.();
      stop = isIntersecting ? listen(notify) : null;
      if (isIntersecting) notify();
    });
    if (boxRef.current) seen.observe(boxRef.current);
    return () => {
      seen.disconnect();
      stop?.();
    };
  }, []);
  const current = useSyncExternalStore(subscribe, read, () => null);
  const left = current === null ? null : Math.max(0, Math.floor((new Date(target).getTime() - current) / 1000));
  if (left === 0) return null;

  return (
    <div ref={boxRef} role="timer" aria-label="Temps restant avant le match" className="grid max-w-xl grid-cols-4 gap-2 sm:gap-3">
      {UNITS.map(([label, seconds, cycle]) => {
        const value = left === null ? "--" : String(Math.floor(left / seconds) % cycle).padStart(2, "0");
        return (
          <span key={label} className="flex flex-col items-center gap-1 overflow-hidden rounded-md border border-border bg-surface py-3 sm:py-4">
            <span key={value} className="animate-word-in text-3xl leading-none font-extrabold tracking-tighter tabular-nums sm:text-5xl">
              {value}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">{label}</span>
          </span>
        );
      })}
    </div>
  );
}
