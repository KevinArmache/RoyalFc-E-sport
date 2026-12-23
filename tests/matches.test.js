import { describe, expect, it } from "vitest";
import { contextOf, groupStandings, isOfferOpen, outcome, sortFixtures, standingExtract } from "@/lib/matches";

const NOW = Date.UTC(2026, 11, 23, 15);
const HOUR = 3_600_000;
const at = (hours) => new Date(NOW + hours * HOUR);
const match = (id, status, startsAt = null) => ({ id, status, startsAt });
const ids = (list) => list.map(({ id }) => id);

describe("calendrier", () => {
  const matches = [
    match("sans-date", "SCHEDULED"), match("loin", "SCHEDULED", at(200)), match("bientot", "SCHEDULED", at(30)),
    match("reporte", "POSTPONED", at(10)), match("annule", "CANCELLED", at(5)), match("oublie", "SCHEDULED", at(-80)),
    match("ancien", "FINISHED", at(-300)), match("recent", "FINISHED", at(-20)),
  ];

  it("range les matchs à venir par date, sans date en dernier, et les résultats du plus récent au plus ancien", () => {
    const { upcoming, results, cancelled } = sortFixtures(matches, NOW);
    expect(ids(upcoming)).toEqual(["reporte", "bientot", "loin", "sans-date"]);
    expect(ids(results)).toEqual(["recent", "ancien"]);
    expect(ids(cancelled)).toEqual(["annule"]);
  });

  it("choisit le prochain match : en cours, puis prévu, puis reporté", () => {
    expect(sortFixtures(matches, NOW).next.id).toBe("bientot");
    expect(sortFixtures([...matches, match("direct", "LIVE", at(-1))], NOW).next.id).toBe("direct");
    expect(sortFixtures([match("reporte", "POSTPONED", at(10))], NOW).next.id).toBe("reporte");
    expect(sortFixtures([], NOW).next).toBeNull();
  });

  it("garde un match commencé le temps d'être joué", () => {
    expect(sortFixtures([match("commence", "SCHEDULED", at(-2))], NOW).next.id).toBe("commence");
    expect(sortFixtures([match("fini", "SCHEDULED", at(-4))], NOW).next).toBeNull();
  });

  it("situe un match : jeu, tournoi ou compétition, tour", () => {
    expect(contextOf({ competition: "Coupe", round: "Finale" })).toBe("Coupe, Finale");
    expect(contextOf({ game: { name: "Jeu" }, tournament: { name: "Open" }, competition: "Oubliée", round: null })).toBe("Jeu, Open");
    expect(contextOf({ game: null, tournament: null, competition: null, round: null })).toBe("");
  });

  it("donne l'issue vue du club", () => {
    expect(outcome({ scoreFor: 2, scoreAgainst: 1 }).letter).toBe("V");
    expect(outcome({ scoreFor: 0, scoreAgainst: 0 }).letter).toBe("N");
    expect(outcome({ scoreFor: 0, scoreAgainst: 3 }).letter).toBe("D");
    expect(outcome({ scoreFor: null, scoreAgainst: null })).toBeNull();
  });
});

describe("classement", () => {
  const table = (size, club) => Array.from({ length: size }, (_, i) => ({ rank: i + 1, isClub: i + 1 === club }));
  const ranks = (rows) => rows.map(({ rank }) => rank);

  it("groupe les lignes par compétition et par saison", () => {
    const rows = [["2026", "Coupe"], ["2026", "Ligue"], ["2026", "Coupe"], ["2025", "Ligue"]].map(([season, competition]) => ({ season, competition }));
    expect(groupStandings(rows).map(({ key, rows: { length } }) => [key, length])).toEqual([["2026|Coupe", 2], ["2026|Ligue", 1], ["2025|Ligue", 1]]);
  });

  it("montre toujours le club dans l'extrait", () => {
    expect(ranks(standingExtract(table(16, 2)))).toEqual([1, 2, 3, 4, 5]);
    expect(ranks(standingExtract(table(16, 9)))).toEqual([7, 8, 9, 10, 11]);
    expect(ranks(standingExtract(table(16, 16)))).toEqual([12, 13, 14, 15, 16]);
    expect(ranks(standingExtract(table(3, 3)))).toEqual([1, 2, 3]);
    expect(ranks(standingExtract(table(16, 0)))).toEqual([1, 2, 3, 4, 5]);
  });
});

it("une offre se ferme à la main ou à sa date limite", () => {
  expect(isOfferOpen({ isOpen: true, closesAt: null }, NOW)).toBe(true);
  expect(isOfferOpen({ isOpen: true, closesAt: at(1) }, NOW)).toBe(true);
  expect(isOfferOpen({ isOpen: true, closesAt: at(-1) }, NOW)).toBe(false);
  expect(isOfferOpen({ isOpen: false, closesAt: null }, NOW)).toBe(false);
});
