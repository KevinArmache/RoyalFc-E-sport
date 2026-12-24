"use client";

import { useRef } from "react";
import { ArrowUpRightIcon, PlayIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { Mark } from "@/components/site/logo";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { labelOf, previewOf, ratioOf, useMediaViewer } from "@/components/team/media-viewer";
import { cn } from "@/lib/utils";

const rowsClassName = "flex flex-wrap gap-2 [--row:12rem] after:grow-[999] after:content-[''] sm:gap-3 sm:[--row:17rem] xl:[--row:22rem]";

// Mur d'écrans : chaque clip s'anime sous la souris et s'ouvre en grand. clips : éléments de
// media-viewer, avec credit (« Pseudo, Jeu ») et link pour une adresse sans lecteur intégré.
export function ClipWall({ clips }) {
  // Seuls les clips que l'on peut lire ici passent en plein écran.
  const playable = clips.filter(({ link }) => !link);
  const { gridRef, open, viewer } = useMediaViewer({ team: "esport", items: playable, label: "Clips en plein écran" });
  // Des clips tous larges vont par deux, et le premier prend toute la rangée si leur nombre est impair.
  // Avec des clips verticaux, les rangées gardent la même hauteur sans rien recadrer.
  const wide = playable.every((clip) => ratioOf(clip) > 1.2);
  const lead = wide && playable.length % 2 === 1;

  return (
    <>
      {playable.length > 0 && (
        <ul ref={gridRef} className={wide ? "grid gap-3 md:grid-cols-2" : rowsClassName}>
          {playable.map((clip, position) => (
            <ClipItem key={clip.id} clip={clip} lead={lead && position === 0}>
              <button type="button" onClick={() => open(position)} aria-label={`Regarder : ${labelOf(clip)}`} className="absolute inset-0 z-10" />
            </ClipItem>
          ))}
        </ul>
      )}
      {clips.length > playable.length && (
        <ul className={rowsClassName}>
          {clips.filter(({ link }) => link).map((clip) => (
            <ClipItem key={clip.id} clip={clip} icon={ArrowUpRightIcon}>
              <a href={clip.link} target="_blank" rel="noopener noreferrer" aria-label={`Regarder : ${labelOf(clip)} (nouvel onglet)`} className="absolute inset-0 z-10" />
            </ClipItem>
          ))}
        </ul>
      )}
      {viewer}
    </>
  );
}

function ClipItem({ clip, lead = false, icon: Icon = PlayIcon, children }) {
  const videoRef = useRef(null);
  const { media, caption, credit, isExample } = clip;
  const ratio = ratioOf(clip);
  const preview = previewOf(clip);

  function play({ pointerType }) {
    if (pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    videoRef.current?.play().catch(() => {});
  }
  function stop() {
    if (!videoRef.current) return;
    videoRef.current.pause();
    videoRef.current.currentTime = 0;
  }

  return (
    <li
      {...exampleProps(clip)}
      {...reveal}
      onPointerEnter={play}
      onPointerLeave={stop}
      className={cn(
        "group relative max-w-full overflow-hidden rounded-md bg-surface-strong focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary sm:rounded-lg",
        lead && "max-h-[80svh] w-full md:col-span-2",
      )}
      style={{ aspectRatio: ratio, flexGrow: ratio, flexBasis: `calc(var(--row) * ${ratio.toFixed(3)})` }}
    >
      {preview ? (
        <CmsImage media={preview} alt="" sizes={lead ? "100vw" : "(min-width: 768px) 50vw, 100vw"} className="absolute inset-0 size-full object-cover transition-transform duration-1000 ease-expo group-hover:scale-105" />
      ) : (
        <Mark name="esport" className="absolute inset-0 m-auto size-1/3 opacity-15" />
      )}
      {/* Aperçu muet, chargé seulement quand la souris arrive. */}
      {media?.kind === "VIDEO" && (
        <video
          ref={videoRef}
          src={media.url}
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
      )}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-black/85 to-transparent" />
      <ExampleBadge show={isExample} className="absolute top-3 left-3 border-transparent bg-background" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 text-white sm:p-5">
        <div className="min-w-0">
          <p className="text-lg leading-tight font-extrabold tracking-tight text-balance sm:text-2xl">{caption}</p>
          {credit && <p className="mt-1 text-sm opacity-75">{credit}</p>}
        </div>
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 ease-spring group-hover:scale-110 sm:size-14">
          <Icon className={cn("size-5 sm:size-6", Icon === PlayIcon && "fill-current")} />
        </span>
      </div>
      {children}
    </li>
  );
}
