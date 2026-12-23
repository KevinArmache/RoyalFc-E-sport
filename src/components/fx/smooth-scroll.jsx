"use client";

import { useEffect } from "react";

// Défilement à la molette adouci (Lenis), à la souris seulement. Au doigt, celui du téléphone reste
// le plus fluide. Les ancres de la page glissent dans les deux cas.
// Une fenêtre ouverte (galerie, fiche d'un joueur) garde le défilement pour elle.
const free = () => !document.querySelector("dialog[open], [popover]:popover-open");

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let lenis = null;
    let cancelled = false;
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const load = () =>
        import("lenis").then(({ default: Lenis }) => {
          if (!cancelled) lenis = new Lenis({ autoRaf: true, stopInertiaOnNavigate: true, allowNestedScroll: true, virtualScroll: free });
        });
      if (document.readyState === "complete") load();
      else window.addEventListener("load", load, { once: true });
    }

    function onClick(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.target === "_blank") return;
      const url = new URL(link.href, window.location.href);
      const { origin, pathname } = window.location;
      if (!url.hash || url.origin !== origin || url.pathname !== pathname) return;
      // Une page quittée peut garder un bloc du même nom, caché : seul le visible compte.
      const target = [...document.querySelectorAll(`[id="${CSS.escape(decodeURIComponent(url.hash.slice(1)))}"]`)]
        .find((element) => element.offsetParent !== null);
      if (!target) return;

      event.preventDefault();
      // Next suit cette adresse : useSearchParams reçoit ses paramètres sans repasser par le serveur.
      if (url.href !== window.location.href) window.history.pushState(null, "", url);
      if (lenis) lenis.scrollTo(target, { duration: 1.6 });
      else target.scrollIntoView({ behavior: "smooth" });
      // Le clavier et les lecteurs d'écran reprennent à partir de la cible.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
    // En phase de capture : avant le lien de Next, qui sauterait à l'ancre d'un coup.
    document.addEventListener("click", onClick, true);

    return () => {
      cancelled = true;
      lenis?.destroy();
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
