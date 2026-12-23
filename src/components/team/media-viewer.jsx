"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { CmsImage } from "@/components/team/cms-image";
import { VideoEmbed } from "@/components/team/video-embed";
import { videoPlayer } from "@/lib/video";
import { cn } from "@/lib/utils";

// Un élément à montrer : { id, media, embed, caption, date, isExample }. media : photo, vidéo envoyée ou
// image d'aperçu. embed : adresse d'une vidéo hébergée ailleurs, lue par son propre lecteur.
export const ratioOf = ({ media, embed }) => {
  if (embed) return videoPlayer(embed)?.vertical ? 9 / 16 : 16 / 9;
  return media?.width && media.height ? media.width / media.height : 16 / 9;
};
export const isVideo = ({ media, embed }) => Boolean(embed) || media?.kind === "VIDEO";
export const labelOf = (item) => item.caption || item.media?.alt || (isVideo(item) ? "Vidéo de l'équipe" : "Photo de l'équipe");
// Image d'aperçu, ou null.
export const previewOf = ({ media }) => (media?.kind === "VIDEO" ? media.posterUrl && { ...media, url: media.posterUrl } : media);

// La vignette grandit jusqu'à la photo, et l'inverse à la fermeture (View Transitions API). Sans
// cette API, ou sans animation, le changement est immédiat. arrival : image d'arrivée.
function morph(departure, change, arrival) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!departure || still || !document.startViewTransition) return change();

  let target = null;
  departure.style.viewTransitionName = "photo";
  const transition = document.startViewTransition(() => {
    departure.style.viewTransitionName = "";
    change();
    target = arrival();
    if (target) target.style.viewTransitionName = "photo";
  });
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    if (target) target.style.viewTransitionName = "";
  });
}

const pictureIn = (list, position) => list.current?.children[position]?.querySelector("img") ?? null;

// Affichage plein écran d'une liste, que l'on fait glisser. Renvoie gridRef, à poser sur la liste des
// vignettes (une par élément, dans le même ordre), open(rang), et viewer, à afficher après la liste.
export function useMediaViewer({ team, items, label }) {
  // Élément affiché en grand et vignettes déjà chargées : { index, previews }, ou null.
  const [view, setView] = useState(null);
  const gridRef = useRef(null);
  const dialogRef = useRef(null);
  const trackRef = useRef(null);
  const index = view?.index ?? null;

  function goTo(position, behavior = "smooth") {
    const track = trackRef.current;
    track.scrollTo({ left: position * track.clientWidth, behavior });
  }

  function open(position) {
    morph(
      pictureIn(gridRef, position),
      () => {
        // Chaque vignette tient la place de sa grande image pendant l'arrivée de celle-ci.
        const previews = items.map((_, place) => pictureIn(gridRef, place)?.currentSrc);
        flushSync(() => setView({ index: position, previews }));
        dialogRef.current.showModal();
        goTo(position, "instant");
      },
      () => pictureIn(trackRef, position),
    );
  }

  function close() {
    morph(
      pictureIn(trackRef, index),
      () => {
        dialogRef.current.close();
        flushSync(() => setView(null));
        gridRef.current.children[index]?.scrollIntoView({ block: "nearest", behavior: "instant" });
      },
      () => pictureIn(gridRef, index),
    );
  }

  function onKeyDown(event) {
    if (event.target.tagName === "VIDEO") return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    goTo(index + step);
  }

  // Une vidéo que l'on quitte s'arrête.
  useEffect(() => {
    if (index === null) return;
    [...trackRef.current.children].forEach((slide, position) => {
      if (position !== index) slide.querySelector("video")?.pause();
    });
  }, [index]);

  const viewer = (
    <dialog
      ref={dialogRef}
      // Toujours sur fond noir, quel que soit le thème : les photos y ressortent mieux.
      data-section={team}
      data-theme="dark"
      aria-label={label}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={() => setView(null)}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-background text-foreground backdrop:bg-black"
    >
      {view && (
        <>
          <ul
            ref={trackRef}
            onScroll={({ currentTarget: { scrollLeft, clientWidth } }) => {
              const next = Math.round(scrollLeft / clientWidth);
              if (next !== index) setView({ ...view, index: next });
            }}
            className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]"
          >
            {items.map((item, position) => (
              <Slide
                key={item.id}
                item={item}
                current={position === index}
                near={Math.abs(position - index) < 2}
                preview={view.previews[position]}
                onLeave={close}
              />
            ))}
          </ul>
          <p aria-live="polite" className="absolute top-0 left-0 flex h-20 items-center px-5 text-sm font-bold tabular-nums sm:px-8">
            {index + 1}<span aria-hidden="true" className="mx-1.5 opacity-50">/</span><span className="sr-only"> sur </span>{items.length}
          </p>
          <RoundButton label="Fermer" onClick={close} className="top-4 right-4 sm:right-6">
            <XIcon aria-hidden="true" className="size-5" />
          </RoundButton>
          {/* Au doigt, on fait glisser. */}
          <RoundButton label="Précédente" onClick={() => goTo(index - 1)} disabled={index === 0} className="top-1/2 left-4 -translate-y-1/2 pointer-coarse:hidden sm:left-6">
            <ChevronLeftIcon aria-hidden="true" className="size-6" />
          </RoundButton>
          <RoundButton label="Suivante" onClick={() => goTo(index + 1)} disabled={index === items.length - 1} className="top-1/2 right-4 -translate-y-1/2 pointer-coarse:hidden sm:right-6">
            <ChevronRightIcon aria-hidden="true" className="size-6" />
          </RoundButton>
        </>
      )}
    </dialog>
  );

  return { gridRef, open, viewer };
}

// near : élément affiché ou voisin, chargé sans attendre. current : élément affiché.
function Slide({ item, current, near, preview, onLeave }) {
  const { media, embed, caption, date } = item;
  const ratio = ratioOf(item);
  const size = { width: `min(100%, calc((100dvh - 12rem) * ${ratio.toFixed(3)}))`, aspectRatio: ratio };

  return (
    <li
      // Toucher le fond noir referme la fenêtre.
      onClick={(event) => {
        if (event.target === event.currentTarget) onLeave();
      }}
      className="flex size-full shrink-0 snap-center snap-always flex-col items-center justify-center gap-4 px-4 sm:px-24"
    >
      <SlideMedia {...{ item, media, embed, current, near, preview, size }} />
      <div className="flex min-h-12 max-w-2xl flex-col items-center gap-1 text-center text-pretty">
        {caption && <p className="font-semibold">{caption}</p>}
        {date && <p className="text-sm text-muted-foreground">{date}</p>}
      </div>
    </li>
  );
}

function SlideMedia({ item, media, embed, current, near, preview, size }) {
  // Le lecteur d'un autre service n'existe que le temps où on le regarde.
  if (embed && current) return <VideoEmbed url={embed} title={labelOf(item)} className="rounded-md" style={size} />;
  if (!embed && media?.kind === "VIDEO") {
    return (
      <video controls playsInline preload="none" poster={media.posterUrl ?? undefined} src={media.url} aria-label={labelOf(item)} className="rounded-md bg-black" style={size} />
    );
  }
  if (!media) return <div className="rounded-md bg-black" style={size} />;
  return (
    <CmsImage
      media={media}
      alt={labelOf(item)}
      sizes="100vw"
      loading={near ? "eager" : "lazy"}
      className="rounded-md bg-cover bg-center object-contain"
      style={{ ...size, ...(preview && { backgroundImage: `url("${preview}")` }) }}
    />
  );
}

function RoundButton({ label, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "absolute grid size-12 place-items-center rounded-full border border-border bg-background text-foreground transition duration-300 hover:bg-surface-strong active:scale-90 disabled:opacity-0",
        className,
      )}
      {...props}
    />
  );
}
