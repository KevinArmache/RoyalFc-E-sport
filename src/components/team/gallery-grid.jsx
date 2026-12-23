"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronLeftIcon, ChevronRightIcon, PlayIcon, XIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { cn } from "@/lib/utils";

const ratioOf = ({ width, height }) => (width && height ? width / height : 16 / 9);
const labelOf = ({ caption, media }) => caption || media.alt || (media.kind === "VIDEO" ? "Vidéo de l'équipe" : "Photo de l'équipe");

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

// Galerie : des rangées de même hauteur, sans recadrer les photos, puis un affichage plein écran que
// l'on fait glisser. items : [{ id, media, caption, date, isExample }].
export function GalleryGrid({ items }) {
  // Photo affichée en grand et vignettes déjà chargées : { index, previews }, ou null.
  const [view, setView] = useState(null);
  const gridRef = useRef(null);
  const dialogRef = useRef(null);
  const trackRef = useRef(null);
  const index = view?.index ?? null;

  const pictureIn = (list, position) => list.current?.children[position]?.querySelector("img") ?? null;

  function goTo(position, behavior = "smooth") {
    const track = trackRef.current;
    track.scrollTo({ left: position * track.clientWidth, behavior });
  }

  function open(position) {
    const thumbnail = pictureIn(gridRef, position);
    morph(
      thumbnail,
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

  return (
    <>
      <ul ref={gridRef} className="flex flex-wrap gap-2 [--row:8.5rem] after:grow-[999] after:content-[''] sm:gap-3 sm:[--row:15rem] xl:[--row:20rem]">
        {items.map((item, position) => {
          const { id, media } = item;
          const ratio = ratioOf(media);
          return (
            <li
              key={id}
              {...exampleProps(item)}
              {...reveal}
              className="max-w-full"
              style={{ flexGrow: ratio, flexBasis: `calc(var(--row) * ${ratio.toFixed(3)})` }}
            >
              <button
                type="button"
                onClick={() => open(position)}
                aria-label={`Agrandir : ${labelOf(item)}`}
                className="group relative block w-full overflow-hidden rounded-md bg-surface-strong sm:rounded-lg"
                style={{ aspectRatio: ratio }}
              >
                <Thumbnail media={media} />
                {media.kind === "VIDEO" && (
                  <span aria-hidden="true" className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-background text-foreground transition-transform duration-500 ease-spring group-hover:scale-110">
                    <PlayIcon className="size-6 fill-current" />
                  </span>
                )}
                <ExampleBadge show={item.isExample} className="absolute top-2 left-2 border-transparent bg-background sm:top-3 sm:left-3" />
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        // Toujours sur fond noir, quel que soit le thème : les photos y ressortent mieux.
        data-section="football"
        data-theme="dark"
        aria-label="Galerie en plein écran"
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
                <Slide key={item.id} item={item} near={Math.abs(position - index) < 2} preview={view.previews[position]} onLeave={close} />
              ))}
            </ul>
            <p aria-live="polite" className="absolute top-0 left-0 flex h-20 items-center px-5 text-sm font-bold tabular-nums sm:px-8">
              {index + 1}<span aria-hidden="true" className="mx-1.5 opacity-50">/</span><span className="sr-only"> sur </span>{items.length}
            </p>
            <RoundButton label="Fermer" onClick={close} className="top-4 right-4 sm:right-6">
              <XIcon aria-hidden="true" className="size-5" />
            </RoundButton>
            {/* Au doigt, la galerie se fait glisser. */}
            <RoundButton label="Précédente" onClick={() => goTo(index - 1)} disabled={index === 0} className="top-1/2 left-4 -translate-y-1/2 pointer-coarse:hidden sm:left-6">
              <ChevronLeftIcon aria-hidden="true" className="size-6" />
            </RoundButton>
            <RoundButton label="Suivante" onClick={() => goTo(index + 1)} disabled={index === items.length - 1} className="top-1/2 right-4 -translate-y-1/2 pointer-coarse:hidden sm:right-6">
              <ChevronRightIcon aria-hidden="true" className="size-6" />
            </RoundButton>
          </>
        )}
      </dialog>
    </>
  );
}

// Une photo prend ses couleurs en arrivant à l'écran.
function Thumbnail({ media }) {
  const className = "absolute inset-0 size-full object-cover grayscale transition-[scale,filter] duration-1000 ease-expo group-hover:scale-105 in-data-revealed:grayscale-0 in-data-revealed:delay-200";
  const source = media.kind === "VIDEO" ? media.posterUrl : media.url;
  if (!source) return null;
  return <CmsImage media={{ ...media, url: source }} alt="" sizes="(min-width: 1280px) 34rem, (min-width: 640px) 50vw, 60vw" className={className} />;
}

// near : photo affichée ou voisine, chargée sans attendre.
function Slide({ item, near, preview, onLeave }) {
  const { media, caption, date } = item;
  const ratio = ratioOf(media);
  const size = { width: `min(100%, calc((100dvh - 12rem) * ${ratio.toFixed(3)}))`, aspectRatio: ratio };

  return (
    <li
      // Toucher le fond noir referme la galerie.
      onClick={(event) => {
        if (event.target === event.currentTarget) onLeave();
      }}
      className="flex size-full shrink-0 snap-center snap-always flex-col items-center justify-center gap-4 px-4 sm:px-24"
    >
      {media.kind === "VIDEO" ? (
        <video controls playsInline preload="none" poster={media.posterUrl ?? undefined} src={media.url} aria-label={labelOf(item)} className="rounded-md bg-black" style={size} />
      ) : (
        <CmsImage
          media={media}
          alt={labelOf(item)}
          sizes="100vw"
          loading={near ? "eager" : "lazy"}
          className="rounded-md bg-cover bg-center object-contain"
          style={{ ...size, ...(preview && { backgroundImage: `url("${preview}")` }) }}
        />
      )}
      <div className="flex min-h-12 max-w-2xl flex-col items-center gap-1 text-center text-pretty">
        {caption && <p className="font-semibold">{caption}</p>}
        {date && <p className="text-sm text-muted-foreground">{date}</p>}
      </div>
    </li>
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
