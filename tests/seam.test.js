import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const WIDE = { width: 1440, visible: 900, portrait: false };
const TALL = { width: 390, visible: 760, portrait: true };
const corners = ({ width, visible }) => [[0, 0], [width, 0], [0, visible], [width, visible]];
const distance = ([a, b, c], [x, y]) => a * x + b * y + c;

// La ligne garde son état dans le module : chaque test en reçoit un neuf.
let lib;
let story;
let frame;

beforeEach(async () => {
  vi.resetModules();
  frame = 0;
  vi.stubGlobal("document", { timeline: { get currentTime() { return frame; } }, documentElement: { dataset: {} } });
  vi.stubGlobal("requestAnimationFrame", () => 1);
  lib = await import("@/three/seam");
  story = await import("@/three/story");
});

afterEach(() => vi.unstubAllGlobals());

// Laisse passer du temps, image par image. Renvoie la place de la ligne à chaque image.
function play(ms) {
  const places = [];
  for (const end = frame + ms; frame < end; ) {
    frame += 16;
    lib.tickSeam();
    places.push(lib.seam.at);
  }
  return places;
}

// La section d'une équipe s'affiche, avec son objet à l'ouverture.
function show(team) {
  story.setStory({ team, chapters: [{ id: "hero", type: "hero", start: 0, read: 100, end: 200 }] });
  lib.landOn(team);
}

describe("ligne entre les deux équipes", () => {
  it.each([["large", WIDE], ["haut", TALL]])("partage un écran %s en deux, le football du côté négatif", (_, view) => {
    const { width, visible, portrait } = view;
    const middle = lib.seamPlane(0, view);
    expect(distance(middle, [width / 2, visible / 2])).toBeCloseTo(0);
    expect(distance(middle, portrait ? [width / 2, 0] : [0, visible / 2])).toBeLessThan(-100);
    expect(distance(middle, portrait ? [width / 2, visible] : [width, visible / 2])).toBeGreaterThan(100);

    for (const corner of corners(view)) {
      expect(distance(lib.seamPlane(1, view), corner)).toBeLessThan(0.001);
      expect(distance(lib.seamPlane(-1, view), corner)).toBeGreaterThan(-0.001);
    }
  });

  // La page est découpée en CSS, la scène 3D par ce calcul : un écart se verrait sur l'objet.
  it.each([
    ["large", WIDE, /\[data-side="esport"\] \{\s*clip-path: polygon\(calc\(var\(--middle\) \+ (\d+)%\) 0/, /--middle: calc\(50% \+ var\(--at, 0\) \* (\d+)%\);\s*\}\s*\[data-side="football"\] \{\s*clip-path: polygon\(-99%/],
    ["haut", TALL, /\[data-side="esport"\] \{\s*clip-path: polygon\(0 calc\(var\(--middle\) \+ (\d+)%\)/, /--middle: calc\(50% \+ var\(--at, 0\) \* (\d+)%\);\s*\}\s*\[data-side="football"\] \{\s*clip-path: polygon\(0 -99%/],
  ])("suit la même pente que globals.css sur un écran %s", (_, view, tilt, travel) => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const slope = Number(css.match(tilt)[1]) / 100;
    const reach = Number(css.match(travel)[1]) / 100;
    const { width, visible, portrait } = view;
    for (const at of [-0.7, 0, 0.3]) {
      const middle = 0.5 + at * reach;
      const ends = portrait
        ? [[0, (middle + slope) * visible], [width, (middle - slope) * visible]]
        : [[(middle + slope) * width, 0], [(middle - slope) * width, visible]];
      for (const end of ends) expect(distance(lib.seamPlane(at, view), end)).toBeCloseTo(0);
    }
  });
});

describe("passage d'une section à l'autre", () => {
  it("change de page une fois l'écran couvert, puis attend la nouvelle page", () => {
    show("football");
    const push = vi.fn();
    const end = vi.fn();
    lib.crossTo("esport", { push, end });

    const sweep = play(900);
    expect(push).not.toHaveBeenCalled();
    expect(sweep.every((place, i) => i === 0 || place <= sweep[i - 1])).toBe(true);
    play(500);
    expect(lib.seam.at).toBe(-1);
    expect(push).toHaveBeenCalledTimes(1);

    play(5000);
    expect(end).not.toHaveBeenCalled();
    expect(lib.seam.pull.esport).toBe(1);

    show("esport");
    play(1200);
    expect(end).toHaveBeenCalledTimes(1);
    expect(lib.isShared()).toBe(false);
    expect(lib.seam).toMatchObject({ at: -1, crossing: null, pull: { football: 0, esport: 0 }, turn: { football: 0, esport: 0 }, peel: 0 });
  });

  it("laisse partir l'objet même si la nouvelle page ne lui donne pas de place", () => {
    show("esport");
    const end = vi.fn();
    lib.crossTo("football", { push: () => story.clearStory(), end });
    play(1400);
    lib.landOn("football");
    play(1600);
    expect(end).toHaveBeenCalledTimes(1);
    expect(lib.seam.at).toBe(1);
  });

  it("s'abandonne si le visiteur revient en arrière", () => {
    show("football");
    const end = vi.fn();
    lib.crossTo("esport", { push() {}, end });
    play(500);
    show("football");
    expect(end).toHaveBeenCalledTimes(1);
    expect(lib.isShared()).toBe(false);
    expect(lib.seam.at).toBe(1);
  });

  it("ne change pas de page une seconde fois si un retour arrière y a déjà mené", () => {
    show("football");
    const push = vi.fn();
    const end = vi.fn();
    lib.crossTo("esport", { push, end });
    play(500);
    show("esport");
    play(2000);
    expect(push).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalledTimes(1);
    expect(lib.seam.at).toBe(-1);
  });

  it("n'avance qu'une fois par image, que la page ou la scène demande", () => {
    show("football");
    lib.crossTo("esport", { push() {}, end() {} });
    play(480);
    const { at } = lib.seam;
    lib.tickSeam();
    lib.tickSeam();
    expect(lib.seam.at).toBe(at);
  });
});

describe("page d'entrée", () => {
  it("attend au milieu, et s'écarte de l'équipe visée", () => {
    lib.openEntrance();
    play(300);
    expect(lib.seam.at).toBe(0);
    expect(lib.isShared()).toBe(true);
    expect(lib.castOf()).toBe("football esport");
    lib.leanSeam(0.42);
    play(2000);
    expect(lib.seam.at).toBeCloseTo(0.42, 2);
  });

  it("donne tout l'écran au côté choisi, depuis la place de la ligne", () => {
    lib.openEntrance();
    lib.leanSeam(0.42);
    play(2000);
    const push = vi.fn();
    const end = vi.fn();
    lib.crossTo("football", { push, end });
    const [first] = play(16);
    expect(first).toBeGreaterThan(0.4);
    play(700);
    expect(push).toHaveBeenCalledTimes(1);

    // La page d'entrée se cache, la section arrive.
    lib.closeEntrance();
    expect(lib.isShared()).toBe(true);
    show("football");
    play(1200);
    expect(end).toHaveBeenCalledTimes(1);
    expect(lib.seam.pull).toEqual({ football: 0, esport: 0 });
  });

  it("ramène la ligne au milieu quand on revient d'une section", () => {
    show("esport");
    lib.landOn(null);
    lib.openEntrance();
    const back = play(1500);
    expect(back[0]).toBeLessThan(-0.8);
    expect(lib.seam.at).toBeCloseTo(0, 1);
    expect(lib.seam.pull.football).toBe(1);
  });
});
