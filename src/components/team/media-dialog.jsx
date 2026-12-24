"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { clsx } from "clsx";
import { VideoEmbed } from "@/components/team/video-embed";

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

const pictureIn = (tile) => tile?.querySelector("img") ?? null;

// Affichage plein écran d'une liste, que l'on fait glisser. children : la liste des vignettes. Voir
// MediaViewer, qui prépare le reste.
export function MediaDialog({ team, label, slides, icons, children }) {
  // Élément affiché en grand et images des vignettes : { index, pictures }, ou null.
  const [view, setView] = useState(null);
  const rootRef = useRef(null);
  const dialogRef = useRef(null);
  const trackRef = useRef(null);
  const index = view?.index ?? null;
  const tiles = () => [...rootRef.current.firstElementChild.children];

  function goTo(position, behavior = "smooth") {
    const track = trackRef.current;
    track.scrollTo({ left: position * track.clientWidth, behavior });
  }

  function onPress({ target }) {
    const button = target.closest("[data-open]");
    if (button) open(tiles().findIndex((tile) => tile.contains(button)));
  }

  function open(position) {
    const list = tiles();
    morph(
      pictureIn(list[position]),
      () => {
        // Chaque vignette prête ses adresses à sa grande image, et tient sa place pendant qu'elle arrive.
        const pictures = list.map((tile) => {
          const picture = pictureIn(tile);
          return picture && { src: picture.src, srcSet: picture.srcset || undefined, shown: picture.currentSrc };
        });
        flushSync(() => setView({ index: position, pictures }));
        dialogRef.current.showModal();
        goTo(position, "instant");
      },
      () => pictureIn(trackRef.current.children[position]),
    );
  }

  function close() {
    const tile = tiles()[index];
    morph(
      pictureIn(trackRef.current.children[index]),
      () => {
        dialogRef.current.close();
        flushSync(() => setView(null));
        tile?.scrollIntoView({ block: "nearest", behavior: "instant" });
      },
      () => pictureIn(tile),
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

  return (
    <>
      <div ref={rootRef} onClick={onPress} className="contents">
        {children}
      </div>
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
              {slides.map((slide, position) => (
                <Slide
                  key={slide.id}
                  slide={slide}
                  picture={view.pictures[position]}
                  current={position === index}
                  near={Math.abs(position - index) < 2}
                  onLeave={close}
                />
              ))}
            </ul>
            <p aria-live="polite" className="absolute top-0 left-0 flex h-20 items-center px-5 text-sm font-bold tabular-nums sm:px-8">
              {index + 1}<span aria-hidden="true" className="mx-1.5 opacity-50">/</span><span className="sr-only"> sur </span>{slides.length}
            </p>
            <RoundButton label="Fermer" onClick={close} className="top-4 right-4 sm:right-6">{icons.close}</RoundButton>
            {/* Au doigt, on fait glisser. */}
            <RoundButton label="Précédente" onClick={() => goTo(index - 1)} disabled={index === 0} className="top-1/2 left-4 -translate-y-1/2 pointer-coarse:hidden sm:left-6">
              {icons.previous}
            </RoundButton>
            <RoundButton label="Suivante" onClick={() => goTo(index + 1)} disabled={index === slides.length - 1} className="top-1/2 right-4 -translate-y-1/2 pointer-coarse:hidden sm:right-6">
              {icons.next}
            </RoundButton>
          </>
        )}
      </dialog>
    </>
  );
}

// near : élément affiché ou voisin, chargé sans attendre. current : élément affiché.
function Slide({ slide, picture, current, near, onLeave }) {
  const { caption, date, ratio } = slide;
  const size = { width: `min(100%, calc((100dvh - 12rem) * ${ratio.toFixed(3)}))`, aspectRatio: ratio };

  return (
    <li
      // Toucher le fond noir referme la fenêtre.
      onClick={(event) => {
        if (event.target === event.currentTarget) onLeave();
      }}
      className="flex size-full shrink-0 snap-center snap-always flex-col items-center justify-center gap-4 px-4 sm:px-24"
    >
      <SlideMedia {...{ slide, picture, current, near, size }} />
      <div className="flex min-h-12 max-w-2xl flex-col items-center gap-1 text-center text-pretty">
        {caption && <p className="font-semibold">{caption}</p>}
        {date && <p className="text-sm text-muted-foreground">{date}</p>}
      </div>
    </li>
  );
}

function SlideMedia({ slide: { label, embed, video }, picture, current, near, size }) {
  // Le lecteur d'un autre service n'existe que le temps où on le regarde.
  if (embed && current) return <VideoEmbed src={embed} title={label} className="rounded-md" style={size} />;
  if (video) {
    return <video controls playsInline preload="none" poster={video.poster ?? undefined} src={video.src} aria-label={label} className="rounded-md bg-black" style={size} />;
  }
  if (!picture) return <div className="rounded-md bg-black" style={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- les adresses de la vignette viennent de next/image
    <img
      loading={near ? "eager" : "lazy"}
      decoding="async"
      alt={label}
      sizes="100vw"
      srcSet={picture.srcSet}
      src={picture.src}
      className="rounded-md bg-cover bg-center object-contain"
      style={{ ...size, ...(picture.shown && { backgroundImage: `url("${picture.shown}")` }) }}
    />
  );
}

function RoundButton({ label, className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={clsx(
        "absolute grid size-12 place-items-center rounded-full border border-border bg-background text-foreground transition duration-300 hover:bg-surface-strong active:scale-90 disabled:opacity-0",
        className,
      )}
      {...props}
    />
  );
}
