import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clipItem } from "@/lib/clips";
import { sortStreams, sortTournaments } from "@/lib/esport";
import { formatRange } from "@/lib/format";
import { videoPlayer } from "@/lib/video";
import { hitsAt, noteAt, notePlace } from "@/three/esport/beats";
import { fightAt } from "@/three/esport/fight";
import { createParts, PARTS, placeParts, SPOTS } from "@/three/esport/pad";

const NOW = Date.UTC(2026, 11, 23, 15);
const day = (days) => new Date(NOW + days * 86_400_000);
const ids = (list) => list.map(({ id }) => id);

describe("tournois", () => {
  const row = (id, status, startsAt = null, endsAt = null) => ({ id, status, startsAt, endsAt });

  it("les range, en corrigeant un état oublié grâce aux dates", () => {
    const sorted = sortTournaments([
      row("loin", "UPCOMING", day(40)), row("bientot", "UPCOMING", day(3), day(4)), row("sans-date", "UPCOMING"),
      row("commence", "UPCOMING", day(-1), day(2)), row("en-cours", "ONGOING", day(-5), day(5)),
      row("oublie", "ONGOING", day(-20), day(-10)), row("ancien", "FINISHED", day(-60)), row("annule", "CANCELLED", day(-90)),
    ], NOW);
    expect(ids(sorted.ongoing)).toEqual(["en-cours", "commence"]);
    expect(ids(sorted.upcoming)).toEqual(["bientot", "loin", "sans-date"]);
    expect(ids(sorted.finished)).toEqual(["oublie", "ancien"]);
    expect(ids(sorted.cancelled)).toEqual(["annule"]);
    expect(sorted.finished[0].status).toBe("FINISHED");
  });
  it("écrit les dates en toutes lettres, sans tiret", () => {
    expect(formatRange(day(80), day(82))).toBe("Du 13 au 15 mars 2027");
    expect(formatRange(day(5), day(12))).toBe("Du 28 décembre 2026 au 4 janvier 2027");
    expect(formatRange(day(80), day(80))).toBe("13 mars 2027");
    expect(formatRange(day(80), null)).toBe("13 mars 2027");
  });
});

describe("streams et clips", () => {
  it("sépare le direct, les rendez-vous et les chaînes", () => {
    const row = (id, isLive, startsAt = null) => ({ id, isLive, startsAt });
    const { live, upcoming, channels } = sortStreams([row("chaine", false), row("passe", false, day(-2)), row("apres", false, day(9)), row("demain", false, day(1)), row("direct", true, day(-1))], NOW);
    expect(ids(live)).toEqual(["direct"]);
    expect(ids(upcoming)).toEqual(["demain", "apres"]);
    expect(ids(channels)).toEqual(["chaine", "passe"]);
  });

  it.each([
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ", "YouTube", "/embed/aqz-KE-bpKQ"],
    ["https://youtu.be/aqz-KE-bpKQ?t=12", "YouTube", "/embed/aqz-KE-bpKQ"],
    ["https://m.youtube.com/shorts/aqz-KE-bpKQ", "YouTube", "/embed/aqz-KE-bpKQ"],
    ["https://www.twitch.tv/exemple", "Twitch", "channel=exemple&parent=royal.example"],
    ["https://www.twitch.tv/videos/123456", "Twitch", "video=123456"],
    ["https://clips.twitch.tv/NomDuClip-abc", "Twitch", "clip=NomDuClip-abc"],
    ["https://kick.com/exemple", "Kick", "player.kick.com/exemple"],
    ["https://www.tiktok.com/@exemple/video/7300000000000000000", "TikTok", "/player/v1/7300000000000000000"],
    ["https://www.facebook.com/exemple/videos/123", "Facebook", encodeURIComponent("https://www.facebook.com/exemple/videos/123")],
  ])("trouve le lecteur de %s", (url, service, part) => {
    const player = videoPlayer(url, "royal.example");
    expect(player.service).toBe(service);
    expect(player.src).toContain(part);
    expect(player.src).toMatch(/^https:\/\//);
  });
  it.each(["https://www.youtube.com/@exemple", "https://twitch.tv/", "https://exemple.com/video", "https://youtube.com.pirate.example/watch?v=aqz-KE-bpKQ", "javascript:alert(1)", "", "pas une adresse"])("laisse « %s » en simple lien", (url) => {
    expect(videoPlayer(url)).toBeNull();
  });

  it("choisit ce que lit un clip : la vidéo envoyée, le lecteur du service, ou un lien", () => {
    const base = { id: "c", title: "Clip", url: null, video: null, poster: null, player: null, game: { name: "Jeu", cover: { url: "jeu.webp" } }, isExample: false };
    const video = { url: "clip.mp4", kind: "VIDEO", posterUrl: null };
    expect(clipItem({ ...base, video })).toMatchObject({ media: { url: "clip.mp4", posterUrl: "jeu.webp" }, embed: null, link: null, credit: "Jeu" });
    expect(clipItem({ ...base, url: "https://youtu.be/aqz-KE-bpKQ" })).toMatchObject({ embed: "https://youtu.be/aqz-KE-bpKQ", link: null });
    expect(clipItem({ ...base, url: "https://exemple.com/clip", player: { name: "Nom", nickname: "Pseudo" } })).toMatchObject({ embed: null, link: "https://exemple.com/clip", credit: "Pseudo, Jeu" });
  });
});

describe("la manette", () => {
  const place = (options) => {
    const parts = createParts();
    placeParts(parts, options);
    return Object.fromEntries(PARTS.map((name, i) => [name, { move: [...parts.move.slice(i * 4, i * 4 + 3)], turn: [...parts.turn.slice(i * 4, i * 4 + 4)] }]));
  };

  it("ses pièces sont dans le même ordre que dans le modèle", () => {
    const list = readFileSync("assets/3d/build_esport.py", "utf8").match(/^PARTS = \[([^\]]+)\]/m)[1];
    expect([...list.matchAll(/"(\w+)"/g)].map(([, name]) => name)).toEqual(PARTS);
  });
  it("montée, chaque pièce est à sa place", () => {
    for (const [name, { move, turn }] of Object.entries(place({}))) {
      expect(Math.hypot(...move), name).toBe(0);
      expect(turn).toEqual([0, 0, 0, 1]);
    }
  });
  it("éclatée, tout s'écarte sauf le cœur ; en éclats, tout vole", () => {
    for (const options of [{ explode: 1 }, { burst: 1 }]) {
      for (const [name, { move, turn }] of Object.entries(place(options))) {
        expect(Math.hypot(...turn), name).toBeCloseTo(1, 4);
        if (name !== "core") expect(Math.hypot(...move), name).toBeGreaterThan(0.8);
      }
    }
    expect(Math.hypot(...place({ explode: 1 }).core.move)).toBe(0);
  });
  it("une touche enfoncée rentre, et elle seule", () => {
    const parts = place({ pressed: { keyDown: 1 } });
    expect(parts.keyDown.move[2]).toBeLessThan(0);
    expect(parts.keyUp.move[2]).toBeCloseTo(0);
  });
});

describe("le rythme et le duel", () => {
  it("une note suit sa piste, puis atterrit sur sa commande", () => {
    const target = SPOTS[noteAt(0)[1]];
    expect(notePlace(0, -8, target, 6)).toBeNull();
    expect(notePlace(0, -5, target, 6).z).toBeLessThan(notePlace(0, -1, target, 6).z);
    const end = notePlace(0, 0, target, 6);
    expect(Math.hypot(end.x - target[0], end.y - target[1], end.z - target[2])).toBeLessThan(0.02);
    expect(notePlace(0, 0.1, target, 6)).toBeNull();
    expect(notePlace(5, 0, target, 6)).toBeNull();
  });
  it("la commande répond au moment du temps, puis se relâche", () => {
    const [lane, control] = noteAt(1);
    expect(hitsAt(1.05).pressed[control]).toBeGreaterThan(0.7);
    expect(hitsAt(1.05).lanes[lane]).toBeGreaterThan(0.7);
    expect(hitsAt(1.9).pressed[control]).toBeLessThan(0.1);
  });
  it("les deux camps perdent de la vie, l'adversaire seul la perd toute", () => {
    let last = { own: 1, rival: 1 };
    for (let i = 0; i <= 200; i += 1) {
      const { health } = fightAt(i / 200);
      for (const side of ["own", "rival"]) {
        expect(health[side]).toBeGreaterThan(0);
        expect(health[side]).toBeLessThanOrEqual(last[side] + 1e-9);
      }
      last = health;
    }
    expect(last.own).toBeLessThan(0.5);
    expect(fightAt(1, 1).health.rival).toBe(0);
    expect(fightAt(1, 1).health.own).toBeGreaterThan(0);
  });
});
