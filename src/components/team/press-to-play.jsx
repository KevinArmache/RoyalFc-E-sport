"use client";

import { useEffect, useRef, useState } from "react";
import { VideoEmbed } from "@/components/team/video-embed";

// Bloc remplacé par un lecteur quand on appuie sur son bouton data-play. src : adresse du lecteur, vide
// s'il n'y en a pas. playerClassName : place du lecteur.
export function PressToPlay({ src, title, playerClassName, children, ...props }) {
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef(null);

  // Le bouton a disparu : le clavier continue dans le lecteur.
  useEffect(() => {
    if (playing) playerRef.current.focus();
  }, [playing]);

  if (playing) return <VideoEmbed ref={playerRef} src={src} title={title} className={playerClassName} />;
  return (
    <div {...props} onClick={({ target }) => target.closest("[data-play]") && setPlaying(true)}>
      {children}
    </div>
  );
}
