import { describe, expect, it } from "vitest";
import { PAGES } from "@/cms/pages";
import { splitIdeas } from "@/lib/ideas";
import { CROWN_SEAT, hasPose, mixPose, poseAt } from "@/three/football/poses";
import { locate } from "@/three/story";

describe("une idée par écran", () => {
  it("change d'écran à chaque ligne vide", () => {
    expect(splitIdeas("Première idée.\n\nDeuxième idée.")).toEqual(["Première idée.", "Deuxième idée."]);
  });
  it("coupe un long paragraphe entre deux phrases, sans perdre un mot", () => {
    const text = "Le club naît dans un quartier. Les premiers matchs se jouent le dimanche ! Qui aurait cru voir autant de monde ? La suite s'écrit chaque semaine, avec les mêmes joueurs et une envie intacte.";
    const ideas = splitIdeas(text, 90);
    expect(ideas.length).toBeGreaterThan(1);
    expect(ideas.join(" ")).toBe(text);
    for (const idea of ideas) expect(idea).toMatch(/[.!?]$/);
  });
  it("accepte un texte vide ou sans point", () => {
    expect(splitIdeas("")).toEqual([]);
    expect(splitIdeas(undefined)).toEqual([]);
    expect(splitIdeas("Sans point final")).toEqual(["Sans point final"]);
  });
});

describe("chapitre affiché selon le défilement", () => {
  const H = 1000;
  // A et B se suivent, un bloc de contenu de 3000 pixels sépare B de C.
  const chapters = [
    { type: "a", start: 0, read: 1000, end: 2000 },
    { type: "b", start: 3000, read: 4000, end: 5000 },
    { type: "c", start: 9000, read: 9500, end: 10000 },
  ];
  const at = (y) => locate(chapters, y, H);

  it("suit la lecture puis l'action", () => {
    expect(at(500)).toMatchObject({ from: { index: 0, u: 0.5, v: 0 }, to: null });
    expect(at(1500)).toMatchObject({ from: { index: 0, u: 1, v: 0.5 }, to: null });
  });
  it("fond deux chapitres voisins l'un dans l'autre", () => {
    expect(at(2500)).toMatchObject({ from: { index: 0 }, to: { index: 1 }, blend: 0.5 });
  });
  it("se met en pause sous le contenu, puis revient", () => {
    expect(at(5500)).toMatchObject({ from: { index: 1, leave: 0.5 }, to: null });
    expect(at(7000)).toBeNull();
    expect(at(8750)).toMatchObject({ from: { index: 2, enter: 0.75, u: 0 }, to: null });
    expect(at(12000)).toBeNull();
    expect(locate([], 0, H)).toBeNull();
  });
});

describe("mise en scène", () => {
  const VIEWS = {
    ordinateur: { width: 1440, height: 900, visible: 900, portrait: 0, anchor: { x: 1000, y: 450, r: 280 } },
    téléphone: { width: 390, height: 844, visible: 760, portrait: 1, anchor: { x: 195, y: 300, r: 150 } },
  };
  const phase = (values) => ({ enter: 1, u: 0, v: 0, leave: 0, ...values });
  // Tout le parcours d'un chapitre : arrivée, lecture, action, départ.
  const STEPS = 400;
  const journey = ["enter", "u", "v", "leave"].flatMap((name, part) =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
      const t = i / STEPS;
      if (name === "enter") return phase({ enter: t });
      if (name === "u") return phase({ u: t });
      if (name === "v") return phase({ u: 1, v: t });
      return phase({ u: 1, v: 1, leave: t });
    }).slice(part > 0 ? 1 : 0),
  );
  const types = Object.keys(PAGES.football.sections);

  it("chaque chapitre de la page a une pose", () => {
    for (const type of [...types, "page", "crowned"]) expect(hasPose(type), type).toBe(true);
    expect(hasPose("text")).toBe(false);
  });

  it.each(Object.keys(VIEWS).flatMap((view) => types.map((type) => [type, view])))("%s sur %s : des valeurs justes et aucun saut", (type, name) => {
    let last = null;
    for (const step of journey) {
      const pose = poseAt(type, step, VIEWS[name]);
      const { q, ...rest } = pose;
      for (const [key, value] of Object.entries(rest)) expect(Number.isFinite(value), `${key} ${JSON.stringify(step)}`).toBe(true);
      expect(Math.hypot(...q)).toBeCloseTo(1, 4);
      expect(pose.dist).toBeGreaterThan(1);
      expect(pose.size).toBeGreaterThan(0);
      if (last) {
        // Un quatre-centième du parcours ne fait jamais bouger le ballon ou la caméra d'un coup. Au
        // loin, le même trajet compte moins à l'écran.
        const reach = pose.dist + Math.hypot(pose.bx - pose.tx, pose.bz - pose.tz);
        const moved = Math.hypot(pose.bx - last.bx, pose.by - last.by, pose.bz - last.bz) / reach;
        expect(moved, `ballon ${JSON.stringify(step)}`).toBeLessThan(0.06);
        expect(Math.abs(Math.log(pose.dist / last.dist)), `caméra ${JSON.stringify(step)}`).toBeLessThan(0.06);
        for (const key of ["px", "py", "yaw", "pitch"]) expect(Math.abs(pose[key] - last[key]), `${key} ${JSON.stringify(step)}`).toBeLessThan(0.03);
      }
      last = pose;
    }
  });

  it("la couronne finit posée sur le ballon", () => {
    expect(poseAt("honours", phase({ u: 1, v: 1 }), VIEWS.ordinateur)).toMatchObject({ crown: 1, crownY: CROWN_SEAT });
    expect(poseAt("honours", phase({ enter: 0 }), VIEWS.ordinateur).crownY).toBeGreaterThan(4);
  });

  it("le ballon finit dans le but", () => {
    const { bz, bx, bulge } = poseAt("competition", phase({ u: 1, v: 1 }), VIEWS.ordinateur);
    expect(bz).toBeLessThan(-36);
    expect(Math.abs(bx)).toBeLessThan(12);
    expect(bulge).toBeGreaterThan(0);
  });

  it("un fondu part d'une pose et arrive à l'autre", () => {
    const [a, b] = ["hero", "origins"].map((type) => poseAt(type, phase({}), VIEWS.ordinateur));
    for (const key of ["dist", "px", "py", "yaw", "bx", "explode"]) {
      expect(mixPose(a, b, 0)[key], key).toBeCloseTo(a[key]);
      expect(mixPose(a, b, 1)[key], key).toBeCloseTo(b[key]);
    }
  });
});
