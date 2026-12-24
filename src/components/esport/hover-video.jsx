"use client";

import { useEffect, useRef } from "react";

// Aperçu muet d'un clip, lu tant que la souris reste sur sa vignette. Rien n'est téléchargé avant.
export function HoverVideo({ src }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    const tile = video.closest("li");

    function play({ pointerType }) {
      if (pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      video.play().catch(() => {});
    }
    function stop() {
      video.pause();
      video.currentTime = 0;
    }
    tile.addEventListener("pointerenter", play);
    tile.addEventListener("pointerleave", stop);
    return () => {
      tile.removeEventListener("pointerenter", play);
      tile.removeEventListener("pointerleave", stop);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      muted
      loop
      playsInline
      preload="none"
      tabIndex={-1}
      aria-hidden="true"
      onPlaying={({ currentTarget }) => currentTarget.toggleAttribute("data-playing", true)}
      onPause={({ currentTarget }) => currentTarget.toggleAttribute("data-playing", false)}
      className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 data-playing:opacity-100"
    />
  );
}
