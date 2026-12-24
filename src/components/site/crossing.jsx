"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SeamLine } from "@/components/site/seam-line";
import { themeOf } from "@/lib/theme";
import { crossTo, followSeam, landOn, measureSeam, opposite, seam, SIDES } from "@/three/seam";
import { touchStory } from "@/three/story";

const teamOf = (pathname) => {
  const [, first] = pathname.split("/");
  return Object.hasOwn(SIDES, first) ? first : null;
};
const isVisible = (element) => element.getClientRects().length > 0;

// Lien qui mène d'une équipe à l'autre, ou de la page d'entrée à une équipe.
function crossingLink({ target }) {
  const link = target instanceof Element ? target.closest("a[href]") : null;
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  const url = new URL(link.href);
  const team = url.origin === window.location.origin ? teamOf(url.pathname) : null;
  if (!team || (!seam.entrance && document.documentElement.dataset.section === team)) return null;
  return { link, team, href: url.pathname + url.search + url.hash };
}

// Passage d'une équipe à l'autre : ses couleurs balaient l'écran derrière une ligne lumineuse, l'objet de
// l'une devient celui de l'autre, puis la page change. En partant de la page d'entrée, c'est le côté
// choisi qui envahit l'écran. Les liens restent de vrais liens : nouvel onglet, retour arrière et
// animations réduites passent par la navigation ordinaire.
//
// football, esport : image fixe de chaque objet, montrée quand sa scène 3D n'est pas prête.
export function Crossing({ football, esport }) {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef(null);
  const flightRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    const covers = Object.fromEntries([...root.querySelectorAll("[data-cover]")].map((cover) => [cover.dataset.cover, cover]));

    // Le visiteur s'approche d'un lien : l'image ou la scène d'en face commence à se charger.
    function onApproach(event) {
      if (seam.crossing || seam.entrance) return;
      const found = crossingLink(event);
      if (!found || seam.next === found.team) return;
      seam.next = found.team;
      covers[found.team].hidden = false;
      touchStory();
    }

    function onClick(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const found = crossingLink(event);
      if (!found && !seam.crossing) return;
      if (!seam.crossing) start(found);
      event.preventDefault();
    }

    function start({ link, team, href }) {
      const fromEntrance = seam.entrance;
      // Couleurs que le visiteur trouvera en arrivant. Il a pu choisir un autre thème que celui de la page
      // d'entrée.
      const theme = themeOf(team);
      const paper = fromEntrance ? link : covers[team].firstElementChild;
      paper.dataset.theme = theme;
      Object.assign(root.dataset, { section: team, theme });
      let unfollow = () => {};

      if (fromEntrance) link.closest("[data-entrance]").dataset.leaving = team;
      else {
        covers[team].hidden = false;
        covers[opposite(team)].hidden = true;
        root.dataset.state = "sweep";
        root.toggleAttribute("data-drawn", html.dataset.stage === "on" && seam.ready[team]);
        measureSeam(covers[team]);
        seam.papers = { ...seam.papers, [team]: paper };
        unfollow = followSeam(root);
        html.dataset.crossing = "";
      }

      router.prefetch(href);
      crossTo(team, {
        push() {
          // La nouvelle page part de son image fixe si la scène de cette équipe n'est pas prête.
          if (html.dataset.stage === "on" && !seam.ready[team]) html.dataset.stage = "wait";
          root.dataset.waiting = "";
          router.push(href);
        },
        end() {
          unfollow();
          flightRef.current?.();
          flightRef.current = null;
          covers[team].hidden = true;
          delete root.dataset.state;
          delete root.dataset.drawn;
          delete root.dataset.waiting;
          delete html.dataset.crossing;
          seam.next = null;
          if (!seam.entrance) seam.papers = { football: null, esport: null };
        },
      });
    }

    // En phase de capture : avant le lien de Next, qui changerait de page tout de suite.
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onApproach, { passive: true });
    document.addEventListener("focusin", onApproach);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onApproach);
      document.removeEventListener("focusin", onApproach);
    };
  }, [router]);

  // Une page vient de s'afficher : le rideau s'efface, l'objet rejoint sa place.
  useEffect(() => {
    const team = teamOf(pathname);
    if (team && seam.crossing === team) {
      const { dataset } = rootRef.current;
      delete dataset.waiting;
      if (dataset.state) dataset.state = "land";
      // La scène 3D emmène l'objet. Sans elle, c'est une image.
      const drawn = document.documentElement.dataset.stage === "on";
      if (!drawn) flightRef.current = flyStill(rootRef.current.querySelector("[data-flight]"));
      if (drawn || flightRef.current) dataset.drawn = "";
    }
    // Page commune : elle garde les couleurs de la dernière équipe visitée.
    landOn(pathname === "/" ? null : (team ?? document.documentElement.dataset.section));
  }, [pathname]);

  return (
    <div ref={rootRef} aria-hidden="true" className="group/crossing pointer-events-none">
      <div className="invisible fixed inset-0 z-60 overflow-clip transition-opacity duration-300 group-data-[state=land]/crossing:opacity-0 group-data-[state]/crossing:visible">
        {Object.entries({ football, esport }).map(([team, still]) => (
          <div key={team} data-cover={team} data-side={team} hidden className="absolute inset-0">
            <div data-section={team} data-theme="light" className="size-full bg-background">
              <div
                data-seam-anchor=""
                className="absolute top-1/2 left-1/2 aspect-square w-[min(76vw,44dvh)] -translate-1/2 group-data-drawn/crossing:invisible wide:w-[min(44vw,66dvh)]"
              >
                {still}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div data-flight="" className="fixed inset-0 z-61 overflow-clip" />
      <SeamLine className="invisible fixed inset-0 z-62 group-data-[state]/crossing:visible" />
      {/* Réseau lent : la page suivante se fait attendre depuis plus d'une demi-seconde. */}
      <div className="fixed inset-x-0 bottom-[max(9dvh,2rem)] z-62 mx-auto hidden h-1 w-28 animate-page-in overflow-clip rounded-full bg-foreground/15 [animation-delay:500ms] group-data-waiting/crossing:block">
        <div className="size-full animate-[fx-shine_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
      </div>
    </div>
  );
}

// Sans scène 3D, l'image fixe part du milieu de l'écran et rejoint son cadre dans la nouvelle page. Une
// copie fait le voyage par-dessus, la page n'apparaissant qu'en fondu. Renvoie de quoi rendre sa place à
// l'image, ou null si la page n'en a pas.
function flyStill(sky) {
  const frame = [...document.querySelectorAll("[data-scene-anchor]")].find(isVisible);
  const image = frame?.querySelector("img");
  if (!image || !seam.anchor) return null;

  const { left, top, width } = frame.getBoundingClientRect();
  const { x, y, r } = seam.anchor;
  const copy = image.cloneNode();
  copy.className = "absolute transition-opacity duration-300 stage:opacity-0";
  Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  sky.replaceChildren(copy);
  image.hidden = true;
  copy.animate(
    [{ transform: `translate(${x - left - width / 2}px, ${y - top - width / 2}px) scale(${(r * 2.24) / width})` }, { transform: "none" }],
    { duration: 900, easing: "cubic-bezier(0.65, 0, 0.2, 1)" },
  );
  return () => {
    image.hidden = false;
    copy.remove();
  };
}
