import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Animations reliées au défilement, déclarées par des attributs dans le HTML du serveur. Ce module
// n'est chargé qu'après la page (voir scroll-scene.jsx) : sans lui, tout reste lisible, à plat.
//
//   data-step      écran de texte d'un chapitre (« title » ou « idea »)
//   data-lift      s'efface en montant quand on quitte l'ouverture
//   data-shout     mot géant dans le rond de couleur, après le but ou la victoire
//   data-strip     bande qui défile de côté pendant que la page descend
//   data-stack     cartes qui s'empilent
//   data-frame     image qui s'ouvre jusqu'aux bords de l'écran
//   data-marquee   bandeau qui accélère avec le défilement

gsap.registerPlugin(ScrollTrigger);
// La barre d'adresse des téléphones change la hauteur visible : rien à recalculer pour autant.
ScrollTrigger.config({ ignoreMobileResize: true });

// Durée de travail, en millisecondes, avant de rendre la main au navigateur.
const SLICE = 12;

const EFFECTS = { strip: pinStrip, step: readStep, lift, shout, stack, frame: openFrame, marquee };
const ANIMATED = Object.keys(EFFECTS).map((name) => `[data-${name}]`).join();

export function mountScrollEffects(root) {
  const media = gsap.matchMedia(root);

  media.add(
    {
      // Toujours vraie : GSAP n'appelle la fonction que si une condition au moins l'est.
      any: "(min-width: 0px)",
      calm: "(prefers-reduced-motion: reduce)",
      // Texte à côté de la scène, et non dessous (variante « wide » de globals.css).
      beside: "(min-aspect-ratio: 11/10)",
      mouse: "(min-width: 64rem) and (hover: hover) and (pointer: fine)",
    },
    (context) => {
      const { calm } = context.conditions;
      if (calm) return undefined;
      let stopped = false;

      // Du haut vers le bas de la page, en rendant la main souvent : toutes ensemble, elles
      // bloqueraient un petit téléphone une demi-seconde.
      async function mountAll() {
        let pause = performance.now() + SLICE;
        for (const element of root.querySelectorAll(ANIMATED)) {
          for (const name of Object.keys(EFFECTS)) {
            if (!(name in element.dataset)) continue;
            // Une fonction renvoyée par l'effet sera appelée quand GSAP remettra tout à plat.
            context.add(() => EFFECTS[name](element, context.conditions));
            if (performance.now() < pause) continue;
            await new Promise((resolve) => setTimeout(resolve, 0));
            if (stopped) return;
            pause = performance.now() + SLICE;
          }
        }
        ScrollTrigger.refresh();
      }
      mountAll();
      return () => {
        stopped = true;
      };
    },
  );

  // Images chargées, texte agrandi, contenu qui s'ouvre : les repères suivent la nouvelle hauteur.
  let height = root.offsetHeight;
  let timer = 0;
  const observer = new ResizeObserver(() => {
    if (Math.abs(root.offsetHeight - height) < 2) return;
    height = root.offsetHeight;
    clearTimeout(timer);
    timer = setTimeout(() => ScrollTrigger.refresh(), 180);
  });
  observer.observe(root);

  return () => {
    observer.disconnect();
    clearTimeout(timer);
    media.revert();
  };
}

// Titre : les mots se lèvent un à un. Idée : ils s'allument au rythme de la lecture, et se lisent déjà
// avant. Puis le texte s'efface en partant, pour laisser la scène libre. Opacité seulement : un lecteur
// d'écran lit toujours tout.
function readStep(step, { beside }) {
  const text = step.querySelector("[data-step-text]");
  const words = step.querySelectorAll("[data-word]");
  const extras = [...text.children].filter((child) => !child.querySelector("[data-word]"));
  const title = step.dataset.step === "title";

  const enter = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: step, start: title ? "top 62%" : "top 48%", end: title ? "top 4%" : "bottom 112%", scrub: 0.5 },
  });
  if (title) enter.from(words, { yPercent: 105, rotate: 7, opacity: 0, transformOrigin: "0% 100%", stagger: 0.35, duration: 1, ease: "power3.out" });
  else enter.fromTo(words, { opacity: 0.48 }, { opacity: 1, stagger: 0.4, duration: 1 });
  if (extras.length > 0) enter.from(extras, { y: 26, opacity: 0, duration: 1, stagger: 0.2 }, title ? 0 : ">-0.4");

  gsap.fromTo(
    text,
    { opacity: 1, y: 0 },
    {
      opacity: 0,
      y: beside ? -70 : -24,
      ease: "power1.in",
      immediateRender: false,
      scrollTrigger: { trigger: step, start: "bottom bottom", end: beside ? "bottom 48%" : "bottom 76%", scrub: true },
    },
  );
}

function lift(text, { beside }) {
  gsap.fromTo(
    text,
    { opacity: 1, y: 0 },
    {
      opacity: 0, y: -90, ease: "power1.in", immediateRender: false,
      scrollTrigger: { trigger: text.closest("section"), start: "top top", end: beside ? "bottom 38%" : "bottom 72%", scrub: true },
    },
  );
}

// Arrive avec le rond de couleur (voir competition dans les poses de three/, et chapter.jsx).
function shout(word) {
  gsap.fromTo(
    word,
    { opacity: 0, scale: 0.5, rotate: -8 },
    {
      opacity: 1, scale: 1, rotate: -4, ease: "back.out(1.7)",
      scrollTrigger: { trigger: word.closest("[data-shout-zone]"), start: "top 6%", end: "top -14%", scrub: 0.25 },
    },
  );
}

// Réservée à la souris : au doigt, la bande se pousse de côté. Sa hauteur vient du CSS (variante
// pinned), la page ne bouge donc pas quand l'animation démarre.
function pinStrip(strip, { mouse }) {
  if (!mouse) return undefined;
  const view = strip.querySelector("[data-strip-view]");
  const track = strip.querySelector("[data-strip-track]");
  const distance = () => Math.max(0, track.scrollWidth - view.clientWidth);

  const slide = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: { trigger: strip, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
  });

  // Au clavier, la page avance jusqu'à la carte qui reçoit le curseur.
  function follow({ target }) {
    const item = target.closest("li");
    const { start, end } = slide.scrollTrigger;
    const progress = Math.min(1, Math.max(0, (item.offsetLeft - view.clientWidth * 0.3) / distance()));
    window.scrollTo({ top: start + (end - start) * progress });
  }
  track.addEventListener("focusin", follow);

  return () => track.removeEventListener("focusin", follow);
}

// Chaque carte reste en haut (position sticky, en CSS) et recule quand la suivante la recouvre.
function stack(list) {
  const cards = [...list.children];
  cards.slice(0, -1).forEach((card, index) => {
    gsap.to(card.firstElementChild, {
      scale: 0.9,
      ease: "none",
      transformOrigin: "50% 0%",
      scrollTrigger: { trigger: cards[index + 1], start: "top bottom", end: "top 20%", scrub: true },
    });
  });
}

function openFrame(frame) {
  const image = frame.querySelector("img");
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: frame, start: "top 85%", end: "bottom bottom", scrub: true },
  });
  timeline
    .fromTo(frame.querySelector("[data-frame-mask]"), { clipPath: "inset(16% 14% 16% 14% round 2rem)" }, { clipPath: "inset(0% 0% 0% 0% round 0rem)" }, 0)
    .fromTo(image, { scale: 1.3 }, { scale: 1 }, 0);
}

// Bandeau sans fin. Sa vitesse et son sens suivent le défilement, puis reviennent au calme.
function marquee(band) {
  const track = band.querySelector("[data-marquee-track]");
  const lap = track.firstElementChild;
  const base = Number(band.dataset.marquee) || 60;
  const move = gsap.quickSetter(track, "x", "px");
  let x = 0;
  let width = 0;
  let sense = Math.sign(base);
  let push = 0;
  let lastY = 0;

  function tick(_, delta) {
    if (width === 0) return;
    const y = window.scrollY;
    const travelled = y - lastY;
    lastY = y;
    const seconds = Math.min(delta, 60) / 1000;
    const velocity = gsap.utils.clamp(-3500, 3500, travelled / seconds);
    push += (velocity - push) * (1 - Math.exp(-seconds * 6));
    if (Math.abs(push) > 60) sense = Math.sign(push) * Math.sign(base);
    x -= sense * (Math.abs(base) + Math.abs(push) * 0.22) * seconds;
    move(gsap.utils.wrap(-width, 0, x));
  }

  // Hors de l'écran, rien à calculer : lire la position de la page à chaque image coûte cher.
  const seen = new IntersectionObserver(([entry]) => {
    gsap.ticker.remove(tick);
    if (!entry.isIntersecting) return;
    width = lap.offsetWidth;
    lastY = window.scrollY;
    push = 0;
    gsap.ticker.add(tick);
  });
  seen.observe(band);

  return () => {
    seen.disconnect();
    gsap.ticker.remove(tick);
    gsap.set(track, { clearProps: "transform" });
  };
}
