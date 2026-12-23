"use client";

import { useEffect, useRef } from "react";
import { loadScrollEffects } from "@/components/fx/scroll-scene";
import { clearStory, setStory, story } from "@/three/story";

// Relie la page à la scène 3D : place de chaque chapitre dans le défilement, position du pointeur, et
// textes animés au rythme de la lecture. word : mot peint au sol pendant l'entraînement.
export function StoryRuntime({ team, word = "", chapters = [], children }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const probe = root.querySelector("[data-screen]");

    function measure() {
      const visible = probe.offsetHeight;
      const scroll = window.scrollY;
      const places = [...root.querySelectorAll("[data-chapter]")].map((element) => {
        const start = element.getBoundingClientRect().top + scroll;
        const end = Math.max(start, start + element.offsetHeight - visible);
        const read = start + (element.querySelector("[data-read]")?.offsetHeight ?? 0) - visible * 0.45;
        return { type: element.dataset.chapter, start, read: Math.min(Math.max(read, start), end), end };
      });

      const box = root.querySelector("[data-scene-anchor]")?.getBoundingClientRect();
      const top = places.find(({ type }) => type === "hero")?.start ?? 0;
      const anchor = box ? { x: box.left + box.width / 2, y: box.top + scroll - top + box.height / 2, r: box.width / 2.24 } : null;
      setStory({ team, chapters: places, anchor, visible, words: { training: word } });
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(probe);

    function onPointerMove({ clientX, clientY, pointerType }) {
      if (pointerType === "touch") return;
      story.pointer.x = (clientX / window.innerWidth) * 2 - 1;
      story.pointer.y = (clientY / window.innerHeight) * 2 - 1;
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const stopEffects = loadScrollEffects(root);

    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      stopEffects();
      clearStory();
    };
  }, [team, word]);

  return (
    <div ref={rootRef} className="relative">
      <div data-screen="" aria-hidden="true" className="pointer-events-none absolute h-svh w-0" />
      {children}
      {chapters.length > 1 && <ChapterRail chapters={chapters} rootRef={rootRef} />}
    </div>
  );
}

// Repère des chapitres, sur le côté des grands écrans.
function ChapterRail({ chapters, rootRef }) {
  const railRef = useRef(null);

  // Chapitre au milieu de l'écran.
  useEffect(() => {
    const links = [...railRef.current.querySelectorAll("a")];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const link = links.find((item) => item.hash === `#${target.id}`);
          if (isIntersecting) link?.setAttribute("aria-current", "true");
          else link?.removeAttribute("aria-current");
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const { id } of chapters) {
      const section = rootRef.current.querySelector(`#${CSS.escape(id)}`);
      if (section) observer.observe(section);
    }

    // Le repère s'efface devant le contenu, qui occupe toute la largeur.
    const covered = new Set();
    const cover = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) covered[isIntersecting ? "add" : "delete"](target);
        railRef.current?.toggleAttribute("data-covered", covered.size > 0);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const sheet of rootRef.current.querySelectorAll("[data-sheet]")) cover.observe(sheet);

    return () => {
      observer.disconnect();
      cover.disconnect();
    };
  }, [chapters, rootRef]);

  return (
    // mix-blend-difference : noir sur blanc, blanc sur noir, sans savoir ce qui passe dessous.
    <nav
      ref={railRef}
      aria-label="Chapitres"
      className="group/rail pointer-events-none fixed top-1/2 right-0 z-30 hidden -translate-y-1/2 text-white mix-blend-difference transition-opacity duration-300 focus-within:opacity-100 xl:block not-focus-within:data-covered:opacity-0"
    >
      <ol>
        {chapters.map(({ id, label }) => (
          <li key={id}>
            {/* Le lien tient dans la marge de la page, son nom s'affiche à côté : il ne recouvre
                jamais un autre lien, et ne prend plus aucun clic une fois effacé. */}
            <a href={`#${id}`} className="group pointer-events-auto relative flex h-9 w-9 items-center justify-end pr-2 group-data-covered/rail:pointer-events-none">
              <span className="pointer-events-none absolute right-full mr-1 text-xs font-bold whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                {label}
              </span>
              <span aria-hidden="true" className="h-0.5 w-3 bg-current opacity-50 transition-all duration-500 ease-expo group-hover:w-6 group-hover:opacity-100 group-aria-[current]:w-6 group-aria-[current]:opacity-100" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
