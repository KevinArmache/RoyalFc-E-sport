"use client";

import { videoPlayer } from "@/lib/video";
import { cn } from "@/lib/utils";

// Lecteur de YouTube, Twitch, Kick, TikTok ou Facebook. À n'afficher qu'après un appui : c'est à ce
// moment que le service reçoit la visite. url : adresse que videoPlayer sait lire.
export function VideoEmbed({ url, title, className, style }) {
  const { src } = videoPlayer(url, window.location.hostname);
  return (
    <iframe
      src={src}
      title={title}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className={cn("border-0 bg-black", className)}
      style={style}
    />
  );
}
