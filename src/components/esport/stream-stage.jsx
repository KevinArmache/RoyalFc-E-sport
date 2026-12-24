"use client";

import { useState } from "react";
import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import { CmsImage } from "@/components/team/cms-image";
import { VideoEmbed } from "@/components/team/video-embed";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { videoPlayer } from "@/lib/video";

// L'écran d'un direct. La plateforme n'est contactée qu'au moment où l'on appuie. picture : image
// d'attente. children : titre et joueur, posés dessus.
export function StreamStage({ url, title, picture, children }) {
  const [playing, setPlaying] = useState(false);
  const player = videoPlayer(url);
  if (playing) return <VideoEmbed url={url} title={title} className="aspect-video max-h-[82svh] w-full rounded-lg" />;

  return (
    // Un écran éteint est noir, même dans une page claire.
    <div
      data-section="esport"
      data-theme="dark"
      className="relative isolate flex min-h-[26rem] w-full flex-col justify-end overflow-hidden rounded-lg bg-background text-foreground sm:aspect-video sm:max-h-[82svh]"
    >
      {picture && (
        <CmsImage
          media={picture}
          alt=""
          sizes="(min-width: 1920px) 1840px, 100vw"
          // Un portrait en hauteur garde le visage dans un écran large.
          className={cn("absolute inset-0 -z-10 size-full object-cover", picture.height > picture.width && "object-[50%_14%]")}
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/45 to-transparent" />
      <div className="flex flex-col gap-6 p-5 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">{children}</div>
        <div className="flex shrink-0 flex-wrap gap-3">
          {player && (
            <Button size="lg" className="rounded-full" onClick={() => setPlaying(true)}>
              <PlayIcon aria-hidden="true" className="fill-current" />
              Regarder ici
            </Button>
          )}
          <Button asChild size="lg" variant="outline" className="rounded-full bg-background/60">
            <a href={url} target="_blank" rel="noopener noreferrer">
              {player ? `Ouvrir sur ${player.service}` : "Ouvrir la diffusion"}
              <ExternalLinkIcon aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
