// Lien entre la page et la scène 3D. La page y écrit ses chapitres et leur place (voir
// components/story/story-runtime.jsx), la scène les lit à chaque image. Un simple objet, hors de
// React : rien ne se redessine quand le visiteur fait défiler. Aucun import de three ici, ce fichier
// fait partie du premier chargement.

export const story = {
  // Équipe racontée : « football » ou « esport ».
  team: null,
  // [{ id, type, start, read, end }] : position du défilement au début du chapitre, à la fin de la
  // lecture et à la fin du chapitre.
  chapters: [],
  // Place du ballon ou de la manette à l'ouverture : centre et rayon en pixels, page en haut.
  anchor: null,
  // Textes repris dans la scène (mot peint au sol).
  words: {},
  // Souris ou doigt, de -1 à 1.
  pointer: { x: 0, y: 0 },
};

const listeners = new Set();

export function subscribeStory(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(event) {
  for (const listener of listeners) listener(event);
}

// La scène relit ce qu'elle doit afficher.
export const touchStory = () => emit({ type: "layout" });

export function setStory(next) {
  Object.assign(story, next);
  touchStory();
}

export function clearStory() {
  setStory({ chapters: [], anchor: null });
}

// Geste du visiteur sur l'objet : « press » (appui) ou « spin » (glissé, dx en pixels).
export const pokeScene = (gesture) => emit({ type: "poke", ...gesture });

// Chapitre affiché et avancement, pour une position de défilement donnée. Renvoie null quand un
// bloc de contenu couvre toute la scène : elle peut alors se mettre en pause.
//
// Deux chapitres qui se suivent se fondent l'un dans l'autre pendant l'écran qui les sépare
// (blend). Si du contenu s'intercale, le premier garde sa pose pendant que le contenu le recouvre
// (leave), le second attend sous le contenu qui se retire (enter).
export function locate(chapters, y, height) {
  let index = chapters.length - 1;
  while (index > 0 && y < chapters[index].start) index -= 1;
  const chapter = chapters[index];
  if (!chapter) return null;

  if (y < chapter.start) {
    const enter = 1 - (chapter.start - y) / height;
    return enter > 0 ? { from: { index, enter, u: 0, v: 0, leave: 0 }, to: null, blend: 0 } : null;
  }

  const past = y - chapter.end;
  const from = {
    index,
    enter: 1,
    u: ratio(y, chapter.start, chapter.read),
    v: ratio(y, chapter.read, chapter.end),
    leave: 0,
  };
  if (past <= 0) return { from, to: null, blend: 0 };

  const next = chapters[index + 1];
  const gap = next ? next.start - chapter.end : Infinity;
  if (gap <= height * 1.05) {
    return { from, to: { index: index + 1, enter: 1, u: 0, v: 0, leave: 0 }, blend: past / gap };
  }

  if (past < height) return { from: { ...from, leave: past / height }, to: null, blend: 0 };
  const enter = 1 - (next ? next.start - y : Infinity) / height;
  return enter > 0 ? { from: { index: index + 1, enter, u: 0, v: 0, leave: 0 }, to: null, blend: 0 } : null;
}

const ratio = (value, start, end) =>
  end > start ? Math.min(1, Math.max(0, (value - start) / (end - start))) : Number(value >= end);
