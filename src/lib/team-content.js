import "server-only";

import { cache } from "react";
import { cacheLife, cacheTag, io } from "next/cache";
import { cacheTagOf, MEDIA_TAG } from "@/cms/tables";
import { mediaSelect, read } from "@/lib/content";
import { db } from "@/lib/db";
import { sortStreams, sortTournaments } from "@/lib/esport";
import { isOfferOpen, sortFixtures } from "@/lib/matches";

// Contenus des collections, tels que le site les montre. Même principe que lib/content.js : le
// visiteur reçoit la version publiée, l'administrateur en aperçu reçoit les brouillons.
// team : « FOOTBALL » ou « ESPORT ».

const media = { select: mediaSelect };
const game = { select: { id: true, slug: true, name: true, description: true, cover: media } };
const player = { select: { id: true, name: true, nickname: true, photo: media } };
const byHand = [{ position: "asc" }, { id: "asc" }];

const LOADERS = {
  players: (client, version, team) =>
    client.player.findMany({ where: { version, team }, orderBy: byHand, include: { photo: media, game } }),
  staff: (client, version, team) =>
    client.staffMember.findMany({ where: { version, team }, orderBy: byHand, include: { photo: media } }),
  matches: (client, version, team) =>
    client.match.findMany({
      where: { version, team },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      include: { opponentLogo: media, game: { select: { name: true } }, tournament: { select: { name: true, url: true } } },
    }),
  standings: (client, version) =>
    client.standingRow.findMany({
      where: { version },
      orderBy: [{ season: "desc" }, { competition: "asc" }, { rank: "asc" }, { id: "asc" }],
      include: { logo: media },
    }),
  trophies: (client, version, team) =>
    client.trophy.findMany({ where: { version, team }, orderBy: byHand, include: { image: media } }),
  news: (client, version, team) =>
    client.article.findMany({
      where: { version, team }, orderBy: [{ displayDate: "desc" }, { id: "desc" }], omit: { body: true }, include: { cover: media },
    }),
  gallery: (client, version, team) =>
    client.galleryItem.findMany({ where: { version, team }, orderBy: byHand, include: { media } }),
  recruitment: (client, version, team) =>
    client.recruitmentOffer.findMany({ where: { version, team }, orderBy: byHand, include: { game: { select: { name: true } } } }),
  games: (client, version) => client.game.findMany({ where: { version }, orderBy: byHand, include: { cover: media } }),
  tournaments: (client, version) =>
    client.tournament.findMany({ where: { version }, orderBy: [{ startsAt: "asc" }, { id: "asc" }], include: { game: { select: { name: true } } } }),
  streams: (client, version) => client.stream.findMany({ where: { version }, orderBy: byHand, include: { player, game } }),
  clips: (client, version) =>
    client.clip.findMany({ where: { version }, orderBy: byHand, include: { video: media, poster: media, player, game } }),
  // Sans équipe, un sponsor soutient les deux.
  sponsors: (client, version, team) =>
    client.sponsor.findMany({
      where: { version, ...(team && { OR: [{ team }, { team: null }] }) }, orderBy: byHand, include: { logo: media },
    }),
};

// Contenus repris dans d'autres : un joueur porte le nom de son jeu, un match celui de son tournoi.
const RELATED = {
  players: ["games"], matches: ["games", "tournaments"], recruitment: ["games"], tournaments: ["games"],
  streams: ["games", "players"], clips: ["games", "players"],
};
const tagsOf = (key) => [cacheTagOf(key), ...(RELATED[key] ?? []).map(cacheTagOf), MEDIA_TAG];

async function publishedList(key, team) {
  "use cache";
  cacheLife("max");
  cacheTag(...tagsOf(key));
  return LOADERS[key](db, "PUBLISHED", team);
}

const getList = cache((key, team = null) =>
  read(() => publishedList(key, team), (tx) => LOADERS[key](tx, "DRAFT", team)),
);

export const getPlayers = (team) => getList("players", team);
export const getStaff = (team) => getList("staff", team);
export const getStandings = () => getList("standings");
export const getTrophies = (team) => getList("trophies", team);
export const getNews = (team) => getList("news", team);
export const getGallery = (team) => getList("gallery", team);
export const getSponsors = (team) => getList("sponsors", team);
export const getGames = () => getList("games");
export const getClips = () => getList("clips");

// Ces contenus dépendent de l'heure qu'il est : triés de nouveau toutes les heures.
const SORTS = {
  matches: sortFixtures,
  recruitment: (offers, now) => offers.filter((offer) => isOfferOpen(offer, now)),
  tournaments: sortTournaments,
  streams: sortStreams,
};

async function publishedSorted(key, team) {
  "use cache";
  cacheLife("hours");
  cacheTag(...tagsOf(key));
  return SORTS[key](await LOADERS[key](db, "PUBLISHED", team), Date.now());
}

const getSorted = cache((key, team = null) =>
  read(() => publishedSorted(key, team), async (tx) => {
    const rows = await LOADERS[key](tx, "DRAFT", team);
    await io();
    return SORTS[key](rows, Date.now());
  }),
);

export const getFixtures = (team) => getSorted("matches", team);
export const getOpenOffers = (team) => getSorted("recruitment", team);
export const getTournaments = () => getSorted("tournaments");
export const getStreams = () => getSorted("streams");

const loadArticle = (client, version, team, slug) =>
  client.article.findUnique({ where: { version_team_slug: { version, team, slug } }, include: { cover: media } });

export async function publishedArticle(team, slug) {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf("news"), MEDIA_TAG);
  return loadArticle(db, "PUBLISHED", team, slug);
}

export const getArticle = cache((team, slug) =>
  read(() => publishedArticle(team, slug), (tx) => loadArticle(tx, "DRAFT", team, slug)),
);

// Adresses des articles en ligne, pour préparer leurs pages et le plan du site.
export const publishedNews = (team) => publishedList("news", team);
