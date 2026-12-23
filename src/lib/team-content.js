import "server-only";

import { cache } from "react";
import { cacheLife, cacheTag, io } from "next/cache";
import { cacheTagOf, MEDIA_TAG } from "@/cms/tables";
import { mediaSelect, read } from "@/lib/content";
import { db } from "@/lib/db";
import { isOfferOpen, sortFixtures } from "@/lib/matches";

// Contenus des collections, tels que le site les montre. Même principe que lib/content.js : le
// visiteur reçoit la version publiée, l'administrateur en aperçu reçoit les brouillons.
// team : « FOOTBALL » ou « ESPORT ».

const media = { select: mediaSelect };
const byHand = [{ position: "asc" }, { id: "asc" }];

const LOADERS = {
  players: (client, version, team) =>
    client.player.findMany({ where: { version, team }, orderBy: byHand, include: { photo: media } }),
  staff: (client, version, team) =>
    client.staffMember.findMany({ where: { version, team }, orderBy: byHand, include: { photo: media } }),
  matches: (client, version, team) =>
    client.match.findMany({ where: { version, team }, orderBy: [{ startsAt: "asc" }, { id: "asc" }], include: { opponentLogo: media } }),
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
    client.recruitmentOffer.findMany({ where: { version, team }, orderBy: byHand }),
  // Sans équipe, un sponsor soutient les deux.
  sponsors: (client, version, team) =>
    client.sponsor.findMany({
      where: { version, ...(team && { OR: [{ team }, { team: null }] }) }, orderBy: byHand, include: { logo: media },
    }),
};

async function publishedList(key, team) {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTagOf(key), MEDIA_TAG);
  return LOADERS[key](db, "PUBLISHED", team);
}

const getList = cache((key, team) =>
  read(() => publishedList(key, team), (tx) => LOADERS[key](tx, "DRAFT", team)),
);

export const getPlayers = (team) => getList("players", team);
export const getStaff = (team) => getList("staff", team);
export const getStandings = () => getList("standings", null);
export const getTrophies = (team) => getList("trophies", team);
export const getNews = (team) => getList("news", team);
export const getGallery = (team) => getList("gallery", team);
export const getSponsors = (team = null) => getList("sponsors", team);

// Matchs et offres dépendent de l'heure qu'il est : triés de nouveau toutes les heures.
async function publishedFixtures(team) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTagOf("matches"), MEDIA_TAG);
  return sortFixtures(await LOADERS.matches(db, "PUBLISHED", team), Date.now());
}

export const getFixtures = cache((team) =>
  read(() => publishedFixtures(team), async (tx) => {
    const matches = await LOADERS.matches(tx, "DRAFT", team);
    await io();
    return sortFixtures(matches, Date.now());
  }),
);

async function publishedOffers(team) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTagOf("recruitment"));
  const now = Date.now();
  return (await LOADERS.recruitment(db, "PUBLISHED", team)).filter((offer) => isOfferOpen(offer, now));
}

export const getOpenOffers = cache((team) =>
  read(() => publishedOffers(team), async (tx) => {
    const offers = await LOADERS.recruitment(tx, "DRAFT", team);
    await io();
    const now = Date.now();
    return offers.filter((offer) => isOfferOpen(offer, now));
  }),
);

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
