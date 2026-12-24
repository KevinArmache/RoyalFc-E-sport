import { getPageDefinition } from "@/cms/pages";
import { getSeo, getSettings } from "@/lib/content";
import { contextOf } from "@/lib/matches";
import { siteUrl } from "@/lib/site-url";
import { TEAMS } from "@/lib/teams";

export { SITE_NAME } from "@/cms/settings";

// Métadonnées d'une page publique : titre, description et adresse canonique. L'aperçu de partage
// reprend le titre et la description, avec l'image du fichier opengraph-image le plus proche. Pas
// de champ openGraph ici : il effacerait celui de la mise en page racine, image comprise.
export function pageMetadata({ title, absoluteTitle, description, path }) {
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: { canonical: path },
  };
}

// Métadonnées d'une page dont le référencement se règle dans le dashboard. L'image choisie
// remplace celle du fichier opengraph-image.
export async function cmsMetadata(page) {
  const [{ title, description, ogImage, noindex }, { name }] = await Promise.all([getSeo(page), getSettings()]);
  return {
    ...pageMetadata({ absoluteTitle: title, description, path: getPageDefinition(page).path }),
    ...(noindex && { robots: PRIVATE_ROBOTS }),
    ...(ogImage && {
      openGraph: {
        type: "website",
        locale: "fr_FR",
        siteName: name,
        images: [{ url: ogImage.url, width: ogImage.width ?? undefined, height: ogImage.height ?? undefined, alt: ogImage.alt }],
      },
    }),
  };
}

// Un article a ses propres textes. Sa photo sert d'image de partage. Un exemple reste hors de Google.
export async function articleMetadata(team, article) {
  const { title, excerpt, seoTitle, seoDescription, cover, slug, displayDate, isExample } = article;
  const description = seoDescription || excerpt || `Une actualité de ${TEAMS[team].name}, publiée sur le site du club.`;
  const { name } = await getSettings();
  return {
    ...pageMetadata({ title: seoTitle || title, description, path: `${TEAMS[team].href}/news/${slug}` }),
    ...(isExample && { robots: PRIVATE_ROBOTS }),
    ...(cover && {
      openGraph: {
        type: "article",
        locale: "fr_FR",
        siteName: name,
        publishedTime: displayDate.toISOString(),
        images: [{ url: cover.url, width: cover.width ?? undefined, height: cover.height ?? undefined, alt: cover.alt }],
      },
    }),
  };
}

// Pages réservées à l'équipe : jamais dans Google.
export const PRIVATE_ROBOTS = { index: false, follow: false };

// Données structurées du club et de ses deux équipes, repérées par leur @id.
const clubNode = (settings) => ({
  "@type": "SportsOrganization",
  "@id": `${siteUrl}/#club`,
  name: settings.name,
  url: siteUrl,
  logo: `${siteUrl}/icons/icon-512.png`,
  ...(settings.contactEmail && { email: settings.contactEmail }),
  ...(settings.phone && { telephone: settings.phone }),
  ...(settings.address && { address: settings.address }),
  ...(settings.socials.length > 0 && { sameAs: settings.socials.map(({ url }) => url) }),
});

export async function clubJsonLd() {
  const settings = await getSettings();
  const club = clubNode(settings);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { ...club, subOrganization: Object.values(TEAMS).map((team) => ({ "@id": `${siteUrl}${team.href}#team` })) },
      { "@type": "WebSite", "@id": `${siteUrl}/#website`, name: settings.name, url: siteUrl, inLanguage: "fr", publisher: { "@id": club["@id"] } },
    ],
  };
}

// Chemin de la page dans le site : [{ label, path }], du plus général au plus précis.
export const breadcrumbJsonLd = (trail) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(({ label, path }, index) => ({
    "@type": "ListItem", position: index + 1, name: label, item: `${siteUrl}${path}`,
  })),
});

// Les contenus d'exemple ne sont jamais annoncés à Google. Renvoie null s'il ne reste rien à dire.
const real = (rows) => rows.filter(({ isExample }) => !isExample);

export function rosterJsonLd(id, players, staff) {
  const athlete = real(players).map(({ name, nickname }) => ({ "@type": "Person", name, ...(nickname && { alternateName: nickname }) }));
  const coach = real(staff).map(({ name, role }) => ({ "@type": "Person", name, jobTitle: role }));
  if (athlete.length === 0 && coach.length === 0) return null;
  const team = TEAMS[id];
  return {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    "@id": `${siteUrl}${team.href}#team`,
    name: team.name,
    sport: team.label,
    ...(athlete.length > 0 && { athlete }),
    ...(coach.length > 0 && { coach }),
  };
}

// Lieu d'un évènement : une salle, un stade, ou une adresse web s'il se joue « en ligne ».
const placeOf = (place, url) =>
  /en ligne|online/i.test(place)
    ? { eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode", location: { "@type": "VirtualLocation", url } }
    : { eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", location: { "@type": "Place", name: place, address: place } };

// Matchs à venir. Google demande une date et un lieu : sans eux, le match n'est pas annoncé.
export function matchesJsonLd(id, matches) {
  const team = TEAMS[id];
  const events = real(matches).filter(({ startsAt, venue }) => startsAt && venue);
  if (events.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@graph": events.map((match) => {
      const { opponentName, startsAt, venue, isHome, status, tournament } = match;
      const club = { "@type": "SportsTeam", "@id": `${siteUrl}${team.href}#team`, name: team.name };
      const rival = { "@type": "SportsTeam", name: opponentName };
      const [home, away] = id === "esport" || isHome ? [club, rival] : [rival, club];
      const description = contextOf(match);
      return {
        "@type": "SportsEvent",
        name: home === club ? `Royal FC contre ${opponentName}` : `${opponentName} contre Royal FC`,
        startDate: startsAt.toISOString(),
        eventStatus: `https://schema.org/${status === "POSTPONED" ? "EventPostponed" : "EventScheduled"}`,
        ...placeOf(venue, tournament?.url || `${siteUrl}${team.href}/streams`),
        // À l'e-sport, personne ne reçoit.
        ...(id === "esport" ? { competitor: [club, rival] } : { homeTeam: home, awayTeam: away }),
        ...(description && { description }),
      };
    }),
  };
}

// Tournois à venir ou en cours, aux mêmes conditions.
export function tournamentsJsonLd(tournaments) {
  const events = real(tournaments).filter(({ startsAt, location }) => startsAt && location);
  if (events.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@graph": events.map(({ name, game, organizer, startsAt, endsAt, location, url }) => ({
      "@type": "SportsEvent",
      name,
      sport: game.name,
      startDate: startsAt.toISOString(),
      ...(endsAt && { endDate: endsAt.toISOString() }),
      eventStatus: "https://schema.org/EventScheduled",
      ...placeOf(location, url || `${siteUrl}${TEAMS.esport.href}/tournaments`),
      ...(organizer && { organizer: { "@type": "Organization", name: organizer } }),
      ...(url && { url }),
      competitor: { "@id": `${siteUrl}${TEAMS.esport.href}#team` },
    })),
  };
}

// Clips. Google demande une image et une date.
export function clipsJsonLd(clips) {
  const videos = real(clips).filter(({ poster, video }) => poster || video?.posterUrl);
  if (videos.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@graph": videos.map(({ title, url, video, poster, game, createdAt }) => ({
      "@type": "VideoObject",
      name: title,
      description: game ? `${title}, un clip de Royal FC E-sport sur ${game.name}.` : `${title}, un clip de Royal FC E-sport.`,
      thumbnailUrl: [poster?.url ?? video.posterUrl],
      uploadDate: createdAt.toISOString(),
      ...(video ? { contentUrl: video.url } : { url }),
    })),
  };
}

export async function articleJsonLd(id, article) {
  if (article.isExample) return null;
  const { title, excerpt, slug, displayDate, updatedAt, cover } = article;
  const url = `${siteUrl}${TEAMS[id].href}/news/${slug}`;
  const publisher = clubNode(await getSettings());
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    ...(excerpt && { description: excerpt }),
    datePublished: displayDate.toISOString(),
    dateModified: (updatedAt > displayDate ? updatedAt : displayDate).toISOString(),
    mainEntityOfPage: url,
    // Sans photo, l'image de partage du club : Next ajoute un suffixe à l'adresse de celles des équipes.
    image: [cover?.url ?? `${siteUrl}/opengraph-image`],
    author: publisher,
    publisher,
  };
}

export async function teamJsonLd(id) {
  const team = TEAMS[id];
  return {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    "@id": `${siteUrl}${team.href}#team`,
    name: team.name,
    sport: team.label,
    url: `${siteUrl}${team.href}`,
    logo: `${siteUrl}${team.logo.light.src}`,
    parentOrganization: clubNode(await getSettings()),
  };
}
