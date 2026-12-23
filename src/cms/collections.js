// Les contenus gérés dans le dashboard. Pour en ajouter un : une table versionnée (schema.prisma
// et sa migration, avec app.protect_content), puis une entrée ici.
//
//   model      nom du modèle Prisma ; table : nom dans la base
//   team       vrai : la liste a un onglet par équipe
//   sortable   vrai : l'ordre se règle à la main ; sinon orderBy décide
//   title, detail   textes d'une ligne de la liste (detail reçoit aussi le fuseau du club) ;
//              image : champ de la vignette
//   refine     contrôle qui porte sur plusieurs champs, renvoie { champ: "message" }

import { f, TEAM_OPTIONS } from "@/cms/fields";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";

const options = (entries) => Object.entries(entries).map(([value, label]) => ({ value, label }));
const labelOf = (list, value) => list.find((option) => option.value === value)?.label;
const join = (...parts) => parts.filter(Boolean).join(", ");
const formatIn = (options) => (date, timeZone = DEFAULT_TIME_ZONE) =>
  date ? new Intl.DateTimeFormat("fr-FR", { ...options, timeZone }).format(date) : null;
const shortDate = formatIn({ dateStyle: "medium", timeStyle: "short" });
const day = formatIn({ dateStyle: "medium" });

const isEsport = (values) => values.team === "ESPORT";
const isFootball = (values) => values.team === "FOOTBALL";

const team = f.select("team", "Équipe", { options: TEAM_OPTIONS, required: true, initial: "FOOTBALL" });
const game = (extra) => f.relation("gameId", "Jeu", { to: "games", ...extra });

export const SOCIAL_OPTIONS = options({
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  whatsapp: "WhatsApp",
  twitch: "Twitch",
  discord: "Discord",
});

export const socialsField = (label = "Réseaux sociaux") =>
  f.list("socials", label, {
    addLabel: "Ajouter un réseau",
    columns: [
      { name: "platform", label: "Réseau", type: "select", options: SOCIAL_OPTIONS },
      { name: "url", label: "Adresse", type: "url" },
    ],
  });

const pairsField = (name, label, hint) =>
  f.list(name, label, {
    hint,
    addLabel: "Ajouter une ligne",
    columns: [
      { name: "label", label: "Intitulé", type: "text", max: 60 },
      { name: "value", label: "Valeur", type: "text", max: 120 },
    ],
  });

const MATCH_STATUS = options({
  SCHEDULED: "À venir",
  LIVE: "En direct",
  FINISHED: "Terminé",
  POSTPONED: "Reporté",
  CANCELLED: "Annulé",
});
const TOURNAMENT_STATUS = options({
  UPCOMING: "À venir",
  ONGOING: "En cours",
  FINISHED: "Terminé",
  CANCELLED: "Annulé",
});
const PLATFORMS = options({
  TWITCH: "Twitch",
  YOUTUBE: "YouTube",
  KICK: "Kick",
  TIKTOK: "TikTok",
  FACEBOOK: "Facebook",
  OTHER: "Autre",
});
const TIERS = options({ MAIN: "Principal", OFFICIAL: "Officiel", PARTNER: "Partenaire" });

export const COLLECTIONS = [
  {
    slug: "players",
    model: "player",
    table: "player",
    label: "Joueurs",
    addLabel: "Ajouter un joueur",
    intro: "L'effectif de football et les joueurs e-sport, classés par jeu.",
    team: true,
    sortable: true,
    image: "photo",
    include: { game: true },
    title: (row) => row.nickname ? `${row.name} (${row.nickname})` : row.name,
    detail: (row) => join(row.number !== null && `N° ${row.number}`, row.role, row.game?.name),
    fields: [
      team,
      f.text("name", "Nom", { required: true, max: 80 }),
      f.text("nickname", "Pseudo", { max: 40 }),
      f.number("number", "Numéro", { max: 99, when: isFootball }),
      game({ when: isEsport }),
      f.text("role", "Poste ou rôle", { max: 60, hint: "Par exemple : gardien, milieu, capitaine de jeu." }),
      f.boolean("isCaptain", "Capitaine"),
      f.media("photoId", "Photo", { hint: "Cadrage vertical conseillé." }),
      f.textarea("bio", "Présentation", { max: 1500 }),
      pairsField("stats", "Statistiques", "Par exemple : Buts, 4. Le nombre et l'ordre des lignes sont libres."),
      socialsField(),
    ],
  },
  {
    slug: "staff",
    model: "staffMember",
    table: "staff_member",
    label: "Staff",
    addLabel: "Ajouter un membre du staff",
    intro: "Entraîneurs, managers et encadrement.",
    team: true,
    sortable: true,
    image: "photo",
    title: (row) => row.name,
    detail: (row) => row.role,
    fields: [
      team,
      f.text("name", "Nom", { required: true, max: 80 }),
      f.text("role", "Fonction", { required: true, max: 80 }),
      f.media("photoId", "Photo"),
      f.textarea("bio", "Présentation", { max: 1500 }),
    ],
  },
  {
    slug: "matches",
    model: "match",
    table: "match",
    label: "Matchs",
    addLabel: "Ajouter un match",
    intro: "Le calendrier et les résultats viennent d'ici : un match terminé avec son score devient un résultat.",
    team: true,
    orderBy: [{ startsAt: { sort: "desc", nulls: "first" } }],
    image: "opponentLogo",
    include: { game: true },
    title: (row) =>
      row.scoreFor !== null && row.scoreAgainst !== null
        ? `Royal FC ${row.scoreFor} - ${row.scoreAgainst} ${row.opponentName}`
        : `Royal FC contre ${row.opponentName}`,
    detail: (row, timeZone) => join(shortDate(row.startsAt, timeZone) ?? "Date à confirmer", labelOf(MATCH_STATUS, row.status), row.game?.name, row.competition),
    fields: [
      team,
      f.text("opponentName", "Adversaire", { required: true, max: 80 }),
      f.media("opponentLogoId", "Logo de l'adversaire"),
      f.datetime("startsAt", "Date et heure", { hint: "Heure du club. Laissez vide si la date reste à confirmer." }),
      f.boolean("isHome", "À domicile", { initial: true, when: isFootball }),
      game({ when: isEsport }),
      f.select("status", "État", { options: MATCH_STATUS, required: true, initial: "SCHEDULED" }),
      f.number("scoreFor", "Score de Royal FC", { max: 999 }),
      f.number("scoreAgainst", "Score de l'adversaire", { max: 999 }),
      f.relation("tournamentId", "Tournoi", { to: "tournaments", when: isEsport }),
      f.text("competition", "Compétition", { max: 100 }),
      f.text("season", "Saison", { max: 20 }),
      f.text("round", "Journée ou tour", { max: 60 }),
      f.text("venue", "Lieu", { max: 120 }),
      pairsField("details", "Détails", "Buteurs, cartes jouées, joueur du match..."),
      f.textarea("summary", "Résumé", { max: 2000 }),
    ],
    refine: ({ status, scoreFor, scoreAgainst }) => {
      if ((scoreFor === null) !== (scoreAgainst === null)) {
        return { [scoreFor === null ? "scoreFor" : "scoreAgainst"]: "Indiquez les deux scores, ou aucun." };
      }
      if (status === "FINISHED" && scoreFor === null) return { scoreFor: "Un match terminé a besoin de son score." };
    },
  },
  {
    slug: "standings",
    model: "standingRow",
    table: "standing_row",
    label: "Classement",
    addLabel: "Ajouter une ligne",
    intro: "Le classement de la section football, une ligne par équipe.",
    orderBy: [{ season: "desc" }, { competition: "asc" }, { rank: "asc" }],
    image: "logo",
    title: (row) => `${row.rank}. ${row.teamName}`,
    detail: (row) => join(row.competition, row.season, `${row.points} pts`),
    fields: [
      f.text("competition", "Compétition", { required: true, max: 100 }),
      f.text("season", "Saison", { required: true, max: 20 }),
      f.number("rank", "Rang", { required: true, min: 1, max: 100 }),
      f.text("teamName", "Équipe", { required: true, max: 80 }),
      f.boolean("isClub", "C'est Royal FC", { hint: "La ligne est mise en avant dans le tableau." }),
      f.media("logoId", "Logo"),
      f.number("points", "Points", { required: true, initial: "0", max: 999 }),
      f.number("played", "Matchs joués", { required: true, initial: "0", max: 999 }),
      f.number("won", "Victoires", { required: true, initial: "0", max: 999 }),
      f.number("drawn", "Nuls", { required: true, initial: "0", max: 999 }),
      f.number("lost", "Défaites", { required: true, initial: "0", max: 999 }),
      f.number("goalsFor", "Buts marqués", { required: true, initial: "0", max: 999 }),
      f.number("goalsAgainst", "Buts encaissés", { required: true, initial: "0", max: 999 }),
    ],
    refine: ({ played, won, drawn, lost }) =>
      played !== won + drawn + lost
        ? { played: `Victoires, nuls et défaites font ${won + drawn + lost} matchs, pas ${played}.` }
        : undefined,
  },
  {
    slug: "trophies",
    model: "trophy",
    table: "trophy",
    label: "Palmarès",
    addLabel: "Ajouter un trophée",
    intro: "Les titres et les meilleurs résultats des deux équipes.",
    team: true,
    sortable: true,
    image: "image",
    title: (row) => row.title,
    detail: (row) => join(row.result, row.season),
    fields: [
      team,
      f.text("title", "Titre", { required: true, max: 120 }),
      f.text("result", "Résultat", { max: 60, hint: "Par exemple : vainqueur, finaliste." }),
      f.text("season", "Saison ou année", { max: 20 }),
      f.media("imageId", "Image"),
      f.textarea("description", "Description", { max: 800 }),
    ],
  },
  {
    slug: "games",
    model: "game",
    table: "game",
    label: "Jeux",
    addLabel: "Ajouter un jeu",
    intro: "Les jeux de la section e-sport. Publiez un jeu avant les joueurs et les tournois qui s'y rattachent.",
    sortable: true,
    image: "cover",
    title: (row) => row.name,
    detail: (row) => row.description?.slice(0, 90),
    fields: [
      f.text("name", "Nom", { required: true, max: 80 }),
      f.slug("slug", "Adresse", { from: "name", hint: "Remplie à partir du nom si vous la laissez vide." }),
      f.media("coverId", "Image"),
      f.textarea("description", "Description", { max: 800 }),
    ],
  },
  {
    slug: "tournaments",
    model: "tournament",
    table: "tournament",
    label: "Tournois",
    addLabel: "Ajouter un tournoi",
    intro: "Les tournois e-sport, passés et à venir.",
    orderBy: [{ startsAt: { sort: "desc", nulls: "first" } }],
    include: { game: true },
    title: (row) => row.name,
    detail: (row, timeZone) => join(row.game?.name, labelOf(TOURNAMENT_STATUS, row.status), shortDate(row.startsAt, timeZone), row.result),
    fields: [
      f.text("name", "Nom", { required: true, max: 120 }),
      game({ required: true }),
      f.select("status", "État", { options: TOURNAMENT_STATUS, required: true, initial: "UPCOMING" }),
      f.datetime("startsAt", "Début"),
      f.datetime("endsAt", "Fin"),
      f.text("organizer", "Organisateur", { max: 100 }),
      f.text("location", "Lieu", { max: 120, hint: "Ville, salle ou « En ligne »." }),
      f.text("result", "Résultat de Royal FC", { max: 100 }),
      f.url("url", "Site du tournoi"),
    ],
    refine: ({ startsAt, endsAt }) =>
      startsAt && endsAt && endsAt < startsAt ? { endsAt: "La fin est avant le début." } : undefined,
  },
  {
    slug: "streams",
    model: "stream",
    table: "stream",
    label: "Streams",
    addLabel: "Ajouter un stream",
    intro: "Les chaînes et les directs. Cochez « En direct » quand la diffusion commence, puis publiez.",
    sortable: true,
    include: { player: true, game: true },
    title: (row) => row.title,
    detail: (row) => join(row.isLive && "En direct", labelOf(PLATFORMS, row.platform), row.player?.name, row.game?.name),
    fields: [
      f.text("title", "Titre", { required: true, max: 120 }),
      f.select("platform", "Plateforme", { options: PLATFORMS, required: true, initial: "TWITCH" }),
      f.url("url", "Adresse de la diffusion", { required: true }),
      f.boolean("isLive", "En direct"),
      f.datetime("startsAt", "Prochain direct"),
      f.relation("playerId", "Joueur", { to: "players" }),
      game(),
    ],
  },
  {
    slug: "clips",
    model: "clip",
    table: "clip",
    label: "Clips",
    addLabel: "Ajouter un clip",
    intro: "Les extraits vidéo : un lien YouTube, Twitch ou TikTok, ou une courte vidéo envoyée ici.",
    sortable: true,
    image: "poster",
    include: { player: true, game: true },
    title: (row) => row.title,
    detail: (row) => join(row.player?.name, row.game?.name, row.videoId ? "Vidéo envoyée" : "Lien"),
    fields: [
      f.text("title", "Titre", { required: true, max: 120 }),
      f.url("url", "Lien de la vidéo", { hint: "À préférer pour les vidéos longues." }),
      f.media("videoId", "Ou fichier vidéo", { kind: "VIDEO" }),
      f.media("posterId", "Image d'aperçu"),
      f.relation("playerId", "Joueur", { to: "players" }),
      game(),
    ],
    refine: ({ url, videoId }) => (!url && !videoId ? { url: "Ajoutez un lien ou un fichier vidéo." } : undefined),
  },
  {
    slug: "news",
    model: "article",
    table: "article",
    label: "Actualités",
    addLabel: "Écrire une actualité",
    intro: "Les articles des deux équipes.",
    team: true,
    orderBy: [{ displayDate: "desc" }],
    image: "cover",
    omit: { body: true },
    title: (row) => row.title,
    detail: (row, timeZone) => shortDate(row.displayDate, timeZone),
    fields: [
      team,
      f.text("title", "Titre", { required: true, max: 140 }),
      f.slug("slug", "Adresse", { from: "title", hint: "Remplie à partir du titre si vous la laissez vide." }),
      f.datetime("displayDate", "Date affichée", { required: true }),
      f.media("coverId", "Image principale"),
      f.textarea("excerpt", "Résumé", { max: 300, blank: true, hint: "Affiché dans les listes et lors des partages." }),
      f.richText("body", "Article"),
      f.text("seoTitle", "Titre pour Google", { max: 70, hint: "Facultatif : le titre de l'article est repris." }),
      f.textarea("seoDescription", "Description pour Google", { max: 170, hint: "Facultatif : le résumé est repris." }),
    ],
  },
  {
    slug: "gallery",
    model: "galleryItem",
    table: "gallery_item",
    label: "Galerie",
    addLabel: "Ajouter à la galerie",
    intro: "Les photos et les vidéos des deux équipes.",
    team: true,
    sortable: true,
    image: "media",
    title: (row) => row.caption || row.media?.alt || "Sans légende",
    detail: (row, timeZone) => day(row.takenAt, timeZone),
    fields: [
      team,
      f.media("mediaId", "Photo", { required: true }),
      f.text("caption", "Légende", { max: 160 }),
      f.date("takenAt", "Date de la photo"),
    ],
  },
  {
    slug: "recruitment",
    model: "recruitmentOffer",
    table: "recruitment_offer",
    label: "Recrutement",
    addLabel: "Ajouter une offre",
    intro: "Les postes ouverts. Les candidatures arrivent dans « Messages ».",
    team: true,
    sortable: true,
    include: { game: true },
    title: (row) => row.title,
    detail: (row) => join(row.isOpen ? "Ouverte" : "Fermée", row.role, row.game?.name),
    fields: [
      team,
      f.text("title", "Titre", { required: true, max: 120 }),
      game({ when: isEsport }),
      f.text("role", "Poste ou rôle", { max: 80 }),
      f.boolean("isOpen", "Offre ouverte", { initial: true, hint: "Fermée, elle n'accepte plus de candidature." }),
      f.datetime("closesAt", "Date limite"),
      f.textarea("description", "Description", { max: 3000 }),
      f.textarea("requirements", "Profil recherché", { max: 2000 }),
    ],
  },
  {
    slug: "sponsors",
    model: "sponsor",
    table: "sponsor",
    label: "Sponsors",
    addLabel: "Ajouter un sponsor",
    intro: "Les partenaires du club, d'une équipe ou des deux.",
    sortable: true,
    image: "logo",
    title: (row) => row.name,
    detail: (row) => join(labelOf(TIERS, row.tier), labelOf(TEAM_OPTIONS, row.team) ?? "Les deux équipes"),
    fields: [
      f.text("name", "Nom", { required: true, max: 80 }),
      f.media("logoId", "Logo", { hint: "PNG ou SVG à fond transparent de préférence." }),
      f.select("tier", "Niveau", { options: TIERS, required: true, initial: "PARTNER" }),
      f.select("team", "Équipe soutenue", { options: TEAM_OPTIONS, emptyLabel: "Les deux équipes" }),
      f.url("url", "Site du sponsor"),
    ],
  },
];

export const getCollection = (slug) => COLLECTIONS.find((collection) => collection.slug === slug) ?? null;
