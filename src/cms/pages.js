// Les pages du site : leurs écrans (sections), les textes de départ et le référencement. Tant que
// rien n'est modifié dans le dashboard, le site affiche ces valeurs ; la première modification les
// copie dans la base.

import { f } from "@/cms/fields";
import { PRIVACY_DOCUMENT } from "@/cms/privacy";

const button = (prefix, label) => [
  f.text(`${prefix}Label`, `${label} : texte`, { max: 40, blank: true }),
  f.link(`${prefix}Href`, `${label} : destination`, {
    blank: true,
    hint: "Une page (/esport), une partie de la page (#join) ou une adresse complète.",
  }),
];

const chapterFields = [
  f.text("eyebrow", "Surtitre", { max: 40, blank: true }),
  f.text("title", "Titre", { required: true, max: 90 }),
  f.textarea("text", "Texte", { max: 600, blank: true }),
  f.media("image", "Image"),
  ...button("button", "Bouton"),
];

// id du type : sert aussi d'ancre dans la page (#training).
export const SECTION_TYPES = {
  entry: {
    label: "Choix de l'équipe",
    fields: [
      f.text("footballWord", "Mot côté football", { required: true, max: 14 }),
      f.text("esportWord", "Mot côté e-sport", { required: true, max: 14 }),
      f.text("footballButton", "Bouton football", { required: true, max: 24 }),
      f.text("esportButton", "Bouton e-sport", { required: true, max: 24 }),
    ],
  },
  hero: {
    label: "Ouverture",
    fields: [
      f.text("title", "Titre, première ligne", { required: true, max: 24 }),
      f.text("accent", "Titre, deuxième ligne", { max: 24, blank: true }),
      f.textarea("text", "Texte", { max: 300, blank: true }),
      ...button("button", "Bouton"),
    ],
  },
  origins: { label: "Origines", fields: chapterFields },
  training: { label: "Entraînement", fields: chapterFields },
  competition: {
    label: "Compétition",
    fields: [
      ...chapterFields,
      f.text("shout", "Cri de victoire", { max: 14, blank: true, hint: "Écrit en géant quand le ballon entre dans le filet, ou quand l'adversaire vole en éclats." }),
    ],
  },
  honours: { label: "Palmarès", fields: chapterFields },
  join: { label: "Rejoindre", fields: chapterFields },
  // Bloc libre : le seul que l'on peut ajouter et supprimer.
  text: { label: "Bloc libre", fields: chapterFields, free: true },
  // Haut d'une sous-page.
  intro: {
    label: "Haut de la page",
    fields: [
      f.text("title", "Titre", { required: true, max: 40 }),
      f.textarea("text", "Texte", { max: 300, blank: true }),
    ],
  },
  article: { label: "Texte de la page", fields: [f.richText("body", "Texte")] },
};

// ideas : une idée par écran. Dans le dashboard, une ligne vide les sépare.
const chapter = (eyebrow, title, ideas, buttonLabel = "", buttonHref = "") => ({
  eyebrow, title, text: ideas.join("\n\n"), image: null, buttonLabel, buttonHref,
});

// Sous-page : un titre, une phrase, puis le contenu tiré des collections.
const subPage = (group, label, path, title, text, seo, sections = {}) => ({
  group, label, path, fixed: true, sections: { intro: { title, text }, ...sections }, seo,
});

export const PAGE_GROUPS = { main: "Pages principales", football: "Football", esport: "E-sport", club: "Pages communes" };

// fixed : les sections ne se déplacent pas, ne se masquent pas et ne s'ajoutent pas.
export const PAGES = {
  home: {
    group: "main",
    fixed: true,
    label: "Accueil",
    path: "/",
    sections: {
      entry: { footballWord: "Royal FC", esportWord: "& E-sport", footballButton: "Football", esportButton: "E-sport" },
    },
    seo: {
      title: "Royal FC & E-sport, le site du club",
      description:
        "Royal FC, un club et deux équipes : le football et l'e-sport. Choisissez votre équipe et suivez ses joueurs, ses matchs et ses actualités.",
    },
  },
  football: {
    group: "main",
    label: "Football",
    path: "/football",
    sections: {
      hero: {
        title: "Royal FC",
        accent: "Football",
        text: "Onze joueurs, un ballon, une couronne à défendre.",
        buttonLabel: "Entrer sur le terrain",
        buttonHref: "#origins",
      },
      origins: chapter("Origines", "Tout part d'un ballon", [
        "Un terrain, quelques amis, l'envie de jouer ensemble. Il n'en faut pas plus pour lancer une équipe.",
        "Chacun apporte sa pièce. Assemblées, elles forment un club.",
      ]),
      training: chapter("Entraînement", "Le travail avant le match", [
        "Contrôle, passe, appel. On répète jusqu'à ce que le geste vienne tout seul.",
        "Onze maillots sur le terrain, et un staff qui veille au bord de la touche.",
      ]),
      competition: {
        ...chapter("Compétition", "Place au jeu", [
          "Onze contre onze. On lit le terrain, on se parle, on cherche l'ouverture.",
          "Puis vient le moment où il faut frapper.",
        ]),
        shout: "But !",
      },
      honours: chapter("Palmarès", "La couronne se mérite", [
        "Un trophée tient dans deux mains. Il en faut vingt-deux pour aller le chercher.",
      ]),
      join: chapter("Rejoindre", "Le prochain, c'est vous", [
        "Le ballon s'arrête à vos pieds.",
        "Joueur, entraîneur ou bénévole : dites-nous qui vous êtes et ce que vous aimez faire.",
      ]),
    },
    seo: {
      title: "Royal FC Football : effectif, matchs et actualités",
      description:
        "La section football de Royal FC : effectif, staff, calendrier, résultats, palmarès, actualités et recrutement.",
    },
  },
  esport: {
    group: "main",
    label: "E-sport",
    path: "/esport",
    sections: {
      hero: {
        title: "Royal FC",
        accent: "E-sport",
        text: "La même couronne, manette en main.",
        buttonLabel: "Lancer la partie",
        buttonHref: "#origins",
      },
      origins: chapter("Origines", "Press start", [
        "Une coque, deux sticks, quelques touches. Seule, une manette ne gagne rien.",
        "Une équipe se monte de la même façon, pièce par pièce, joueur après joueur. Quand tout est en place, le courant passe.",
      ]),
      training: chapter("Entraînement", "Chaque touche compte", [
        "Un enchaînement raté ? On recommence, cent fois s'il le faut.",
        "D'abord le rythme, ensuite la vitesse. Le sang-froid vient avec les parties.",
      ]),
      competition: {
        ...chapter("Compétition", "Face à face", [
          "Deux manettes, un seul vainqueur. On encaisse, on observe, on répond.",
          "Une ouverture suffit pour finir la partie.",
        ]),
        shout: "GG !",
      },
      honours: chapter("Palmarès", "Niveau supérieur", [
        "Chaque victoire ouvre le niveau suivant. La couronne attend le dernier en jeu.",
      ]),
      join: chapter("Rejoindre", "Joueur suivant", [
        "Il reste une place à côté de nous.",
        "Compétiteur, streamer, monteur vidéo ou simple passionné : dites-nous à quoi vous jouez, puis appuyez sur Start.",
      ]),
    },
    seo: {
      title: "Royal FC E-sport : joueurs, tournois et streams",
      description:
        "La section e-sport de Royal FC : joueurs par jeu, tournois, résultats, streams, clips, actualités et recrutement.",
    },
  },
  "football-squad": subPage(
    "football", "Effectif", "/football/squad",
    "L'effectif", "Les joueurs et le staff de Royal FC Football.",
    {
      title: "Effectif et staff de Royal FC Football",
      description: "Tous les joueurs de Royal FC Football, poste par poste, avec leur numéro et leur parcours, et les membres du staff.",
    },
  ),
  "football-fixtures": subPage(
    "football", "Calendrier et résultats", "/football/fixtures",
    "Les matchs", "Le prochain rendez-vous, le calendrier et les résultats de l'équipe.",
    {
      title: "Calendrier et résultats de Royal FC Football",
      description: "Le prochain match de Royal FC Football, le calendrier de la saison et tous les résultats, avec les adversaires et les lieux.",
    },
  ),
  "football-standings": subPage(
    "football", "Classement", "/football/standings",
    "Le classement", "La place de l'équipe dans chaque compétition.",
    {
      title: "Classement de Royal FC Football",
      description: "Le classement de Royal FC Football dans chaque compétition : points, victoires, nuls, défaites et différence de buts.",
    },
  ),
  "football-honours": subPage(
    "football", "Palmarès", "/football/honours",
    "Le palmarès", "Les titres et les places d'honneur, saison après saison.",
    {
      title: "Palmarès de Royal FC Football",
      description: "Les trophées et les meilleurs résultats de Royal FC Football, saison après saison.",
    },
  ),
  "football-news": subPage(
    "football", "Actualités", "/football/news",
    "Les actualités", "Les nouvelles du vestiaire et du terrain.",
    {
      title: "Actualités de Royal FC Football",
      description: "Les dernières nouvelles de Royal FC Football : matchs, joueurs, vie du club et annonces.",
    },
  ),
  "football-gallery": subPage(
    "football", "Galerie", "/football/gallery",
    "La galerie", "Les matchs, les entraînements et la vie de l'équipe en images.",
    {
      title: "Galerie photo de Royal FC Football",
      description: "Les photos de Royal FC Football : matchs, entraînements, supporters et coulisses de l'équipe.",
    },
  ),
  "football-join": subPage(
    "football", "Recrutement", "/football/join",
    "Rejoindre l'équipe", "Choisissez une offre ouverte, ou présentez-vous avec une candidature spontanée.",
    {
      title: "Rejoindre Royal FC Football : offres et candidature",
      description: "Les postes ouverts chez Royal FC Football et le formulaire pour envoyer votre candidature à l'équipe.",
    },
  ),
  "esport-players": subPage(
    "esport", "Joueurs", "/esport/players",
    "Les joueurs", "Choisissez un jeu, puis un joueur.",
    {
      title: "Joueurs de Royal FC E-sport, jeu par jeu",
      description: "Les joueurs de Royal FC E-sport, classés par jeu : pseudo, rôle, statistiques et réseaux, et le staff de l'équipe.",
    },
  ),
  "esport-tournaments": subPage(
    "esport", "Tournois et résultats", "/esport/tournaments",
    "Les tournois", "Le prochain match, les compétitions à venir et tous les résultats.",
    {
      title: "Tournois et résultats de Royal FC E-sport",
      description: "Le prochain match de Royal FC E-sport, les tournois à venir et en cours, et tous les résultats de l'équipe.",
    },
  ),
  "esport-streams": subPage(
    "esport", "Streams et clips", "/esport/streams",
    "En direct", "Les diffusions de l'équipe, et les actions à revoir.",
    {
      title: "Streams et clips de Royal FC E-sport",
      description: "Suivez Royal FC E-sport en direct, retrouvez les chaînes des joueurs et regardez les meilleurs clips de l'équipe.",
    },
  ),
  "esport-honours": subPage(
    "esport", "Palmarès", "/esport/honours",
    "Le palmarès", "Les titres et les finales, tournoi après tournoi.",
    {
      title: "Palmarès de Royal FC E-sport",
      description: "Les trophées et les meilleurs résultats de Royal FC E-sport, tournoi après tournoi.",
    },
  ),
  "esport-news": subPage(
    "esport", "Actualités", "/esport/news",
    "Les actualités", "Les nouvelles de l'équipe, entre deux parties.",
    {
      title: "Actualités de Royal FC E-sport",
      description: "Les dernières nouvelles de Royal FC E-sport : tournois, joueurs, streams et annonces de l'équipe.",
    },
  ),
  "esport-gallery": subPage(
    "esport", "Galerie", "/esport/gallery",
    "La galerie", "Les tournois, les entraînements et les coulisses en images.",
    {
      title: "Galerie photo de Royal FC E-sport",
      description: "Les photos de Royal FC E-sport : tournois, entraînements, matériel et coulisses de l'équipe.",
    },
  ),
  "esport-join": subPage(
    "esport", "Recrutement", "/esport/join",
    "Rejoindre l'équipe", "Choisissez une offre ouverte, ou présentez-vous avec une candidature spontanée.",
    {
      title: "Rejoindre Royal FC E-sport : offres et candidature",
      description: "Les postes ouverts chez Royal FC E-sport, joueurs, streamers ou staff, et le formulaire pour envoyer votre candidature.",
    },
  ),
  sponsors: subPage(
    "club", "Sponsors", "/sponsors",
    "Nos sponsors", "Ils avancent avec les deux équipes de Royal FC.",
    {
      title: "Les sponsors de Royal FC & E-sport",
      description: "Les partenaires qui soutiennent les équipes de football et d'e-sport de Royal FC, et comment les rejoindre.",
    },
  ),
  contact: subPage(
    "club", "Contact", "/contact",
    "Nous écrire", "Une question, un match amical, un partenariat : votre message arrive directement au club.",
    {
      title: "Contacter Royal FC & E-sport",
      description: "Écrivez à Royal FC : question, match amical, tournoi, presse ou partenariat, pour l'équipe de football ou d'e-sport.",
    },
  ),
  privacy: subPage(
    "club", "Confidentialité", "/privacy",
    "Vos données", "Ce que le site garde quand vous le visitez ou quand vous nous écrivez.",
    {
      title: "Confidentialité et données personnelles, Royal FC",
      description: "Les données gardées par le site de Royal FC, leur usage, leur durée et la façon de les faire supprimer.",
    },
    { article: { body: PRIVACY_DOCUMENT } },
  ),
};

export const getPageDefinition = (page) => (Object.hasOwn(PAGES, page) ? PAGES[page] : null);

// Sections de départ d'une page, sous la forme des lignes de la base. Leur identifiant est fixe :
// deux administrateurs qui modifient en même temps ne peuvent pas les créer en double.
export const defaultSections = (page) =>
  Object.entries(PAGES[page].sections).map(([type, content], position) => ({
    id: `${page}-${type}`,
    page,
    type,
    position,
    visible: true,
    content,
  }));

export const SEO_FIELDS = [
  f.text("title", "Titre", { required: true, max: 70, hint: "Le titre bleu dans Google. 50 à 60 caractères, c'est l'idéal." }),
  f.textarea("description", "Description", { required: true, max: 170, hint: "Le texte sous le titre. Environ 150 caractères." }),
  f.media("ogImageId", "Image de partage", {
    hint: "Affichée sur WhatsApp et Facebook. 1200 par 630 pixels. Sans image, celle du club est utilisée.",
  }),
  f.boolean("noindex", "Cacher cette page de Google"),
];
