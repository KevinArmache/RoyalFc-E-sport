// Contenu provisoire, pour voir le site rempli en attendant le vrai. Tout est nommé « exemple » et
// marqué isExample : aucun joueur, résultat ou titre réel.
//
// Il s'ajoute de deux façons, sans jamais créer de doublon car les identifiants sont fixes :
//   - pnpm db:examples envoie aussi les images de assets/examples et met le tout en ligne ;
//   - le bouton du dashboard l'ajoute en brouillon, avec les images si elles sont dans la médiathèque.

import { doc, heading, list, paragraph, quote } from "@/cms/document";
import { DEFAULT_TIME_ZONE, utcToZoned, zonedToUtc } from "@/lib/time-zone";

const DAY = 86_400_000;
const NOTE = "Texte d'exemple, à remplacer depuis le dashboard.";
const COMPETITION = "Championnat exemple";

// Un fichier de assets/examples garde toujours le même identifiant dans la médiathèque.
export const EXAMPLE_MEDIA_PREFIX = "example-media-";
export const exampleMediaId = (file) => `${EXAMPLE_MEDIA_PREFIX}${file.replace(/\.\w+$/, "")}`;

const pair = (label, value) => ({ label, value });
// Les deux équipes ont les mêmes identifiants d'exemple, au préfixe près.
const idOf = (kind, team, key) => `example-${kind}-${team.toLowerCase()}-${key}`;

const FOOTBALL_PLAYERS = [
  ["Gardien", "Il garde la cage et parle à sa défense du coup d'envoi au coup de sifflet final.", ["Matchs", "14"], ["Arrêts", "46"], ["Buts encaissés", "9"]],
  ["Défenseur droit", "Il défend son couloir, puis le remonte dès que le ballon est récupéré.", ["Matchs", "12"], ["Passes décisives", "3"]],
  ["Défenseur gauche", "Pied gauche, premier relanceur de l'équipe.", ["Matchs", "13"], ["Passes décisives", "2"]],
  ["Défenseur central", "Il gagne ses duels et place toute la ligne.", ["Matchs", "14"], ["Buts", "2"]],
  ["Défenseur central", "Il lit le jeu avant les autres et sort rarement du terrain sans le ballon.", ["Matchs", "11"], ["Buts", "1"]],
  ["Milieu défensif", "Il récupère, il protège, il donne simple.", ["Matchs", "14"], ["Ballons récupérés", "88"]],
  ["Ailier droit", "Il aime recevoir dans les pieds et partir balle collée.", ["Matchs", "13"], ["Buts", "5"], ["Passes décisives", "6"]],
  ["Milieu", "Il fait le lien entre la défense et l'attaque, sans s'arrêter de courir.", ["Matchs", "12"], ["Buts", "3"], ["Passes décisives", "5"]],
  ["Attaquant", "Il vit dans la surface et n'a besoin que d'une occasion.", ["Matchs", "14"], ["Buts", "11"]],
  ["Meneur de jeu", "Il cherche la passe que personne n'a vue.", ["Matchs", "14"], ["Buts", "7"], ["Passes décisives", "9"]],
  ["Ailier gauche", "Il accélère, il repique, il frappe.", ["Matchs", "10"], ["Buts", "4"], ["Passes décisives", "4"]],
];

const GAMES = [
  ["foot", "Foot exemple", "Cinq contre cinq, des matchs de six minutes et aucun temps mort. Une erreur de placement et le ballon est au fond."],
  ["cards", "Cartes exemple", "Un duel de cartes en trois manches. Il faut lire l'adversaire et garder la bonne carte pour la fin."],
  ["arena", "Arène exemple", "Une île, une zone qui se referme, et une seule équipe debout à la fin de la partie."],
];

const ESPORT_PLAYERS = [
  ["foot", "Meneur de jeu", "Il dicte le rythme et trouve l'espace là où il n'y en a pas.", ["Victoires", "31"], ["Buts par match", "2,4"], ["Niveau", "62"]],
  ["foot", "Gardien", "Des réflexes, du calme, et une relance qui part vite.", ["Victoires", "27"], ["Arrêts par match", "4,1"], ["Niveau", "58"]],
  ["cards", "Stratège", "Il prépare ses parties comme un match d'échecs.", ["Victoires", "44"], ["Manches gagnées", "71 %"], ["Niveau", "80"]],
  ["cards", "Contrôle", "Il laisse venir, puis il retourne la table.", ["Victoires", "38"], ["Manches gagnées", "64 %"], ["Niveau", "74"]],
  ["arena", "Capitaine de jeu", "Il décide quand l'équipe se bat et quand elle attend.", ["Victoires", "19"], ["Placement moyen", "3e"], ["Niveau", "91"]],
  ["arena", "Éclaireur", "Le premier à entrer, le dernier à se faire voir.", ["Victoires", "17"], ["Éliminations", "212"], ["Niveau", "88"]],
];

const NEWS = {
  FOOTBALL: [
    ["semaine-entrainement-exemple", "Une semaine d'entraînement, du lundi au match", "fb-cones", 2,
      "Récupération, travail technique, mise en place : à quoi ressemble la semaine d'une équipe avant de jouer. Article d'exemple.",
      [
        paragraph("Un match dure quatre-vingt-dix minutes. Il se prépare pendant six jours. Voici à quoi peut ressembler une semaine type."),
        heading("Lundi et mardi : récupérer, puis repartir"),
        paragraph("Le début de semaine sert à remettre les jambes en route : footing léger, étirements, puis les premiers ateliers avec ballon."),
        list("Conduite de balle entre les plots", "Passes à deux touches, en mouvement", "Jeu réduit, quatre contre quatre"),
        heading("Mercredi et jeudi : le vif du sujet"),
        paragraph("Les séances les plus longues. On travaille les enchaînements, les coups de pied arrêtés et les sorties de balle, jusqu'à ce que chacun sache où il doit être."),
        quote("À l'entraînement, on a le droit de se tromper. C'est même fait pour ça."),
        heading("La veille : garder du jus"),
        paragraph("Une séance courte, quelques frappes, et tout le monde rentre tôt. Le reste se joue sur le terrain."),
      ]],
    ["vestiaire-avant-match-exemple", "Dans le vestiaire, une heure avant le coup d'envoi", "fb-locker", 6,
      "Les maillots sont prêts, la musique est basse, chacun a ses habitudes. Récit d'exemple d'une heure qui passe vite.",
      [
        paragraph("Les maillots attendent déjà sur les cintres. Le premier arrivé pose son sac toujours à la même place."),
        paragraph("Certains parlent, d'autres mettent leur casque. Le tableau est au mur, les aimants aussi. On relit les consignes une dernière fois."),
        heading("Le dernier mot"),
        paragraph("Il est souvent court. Tout a été dit dans la semaine : il ne reste qu'à se regarder, se serrer la main et sortir."),
        quote("Dans le tunnel, on n'entend plus que les crampons."),
      ]],
    ["lire-un-tableau-tactique-exemple", "Comment lire un tableau tactique", "fb-board", 11,
      "Des ronds, des croix et des flèches : trois repères pour comprendre ce que raconte l'entraîneur. Article d'exemple.",
      [
        paragraph("Vu de loin, un tableau tactique ressemble à un jeu de points à relier. Trois repères suffisent pour le lire."),
        heading("Les ronds et les croix"),
        paragraph("Les ronds sont nos joueurs, les croix sont ceux d'en face. Leur écart raconte déjà la moitié de l'histoire : une équipe serrée défend, une équipe large attaque."),
        heading("Les traits pleins et les pointillés"),
        list("Trait plein : le chemin du ballon", "Pointillés : la course d'un joueur sans le ballon", "Zone entourée : l'espace à attaquer"),
        paragraph("La prochaine fois que vous verrez un match, regardez les joueurs qui n'ont pas le ballon. Ce sont eux qui dessinent l'action."),
      ]],
    ["venir-au-stade-exemple", "Venir au stade : le petit guide du supporter", "fb-stadium", 17,
      "L'heure d'arrivée, la bonne place, les couleurs à porter. Un guide d'exemple, à compléter avec vos vraies informations.",
      [
        paragraph("Un match se vit mieux quand on arrive en avance. Voici de quoi préparer votre venue."),
        list("Arrivez au moins quarante-cinq minutes avant le coup d'envoi", "Portez du noir ou du blanc", "Gardez votre voix pour le dernier quart d'heure"),
        heading("Après le match"),
        paragraph("Les joueurs passent saluer la tribune, victoire ou pas. Restez un peu."),
      ]],
  ],
  ESPORT: [
    ["soiree-de-tournoi-exemple", "Une soirée de tournoi, minute par minute", "es-arena", 3,
      "Du contrôle du matériel à la dernière manche : le déroulé d'un tournoi vu de l'intérieur. Article d'exemple.",
      [
        paragraph("Un tournoi commence bien avant la première partie. Voici comment se passe une soirée, du branchement des manettes à la poignée de main."),
        heading("Dix-huit heures : le matériel"),
        paragraph("On branche, on teste, on recommence. Un câble mal enfoncé peut coûter une manche."),
        heading("Dix-neuf heures : l'échauffement"),
        list("Trois parties courtes pour réveiller les doigts", "Une vérification du son et du micro", "Un verre d'eau, un vrai"),
        heading("Vingt heures : la première manche"),
        paragraph("À partir de là, plus personne ne regarde l'heure."),
        quote("La finale se gagne souvent sur une décision prise en une seconde."),
      ]],
    ["regler-sa-manette-exemple", "Bien régler sa manette en cinq minutes", "es-pad", 8,
      "Sensibilité, zones mortes, disposition des touches : par où commencer quand on débute. Article d'exemple.",
      [
        paragraph("Avant de changer de manette, réglez la vôtre. Cinq minutes suffisent pour sentir la différence."),
        heading("La sensibilité"),
        paragraph("Baissez-la jusqu'à pouvoir vous arrêter exactement où vous voulez, puis remontez d'un cran."),
        heading("Les zones mortes"),
        paragraph("C'est la distance que le stick parcourt avant de réagir. Trop grande, vous êtes en retard. Trop petite, votre visée tremble."),
        list("Changez un seul réglage à la fois", "Jouez trois parties avant de juger", "Notez vos valeurs"),
      ]],
    ["pause-et-performance-exemple", "Pourquoi les bons joueurs font des pauses", "es-headset", 13,
      "Fatigue des yeux, poignets, concentration : jouer mieux, c'est aussi savoir s'arrêter. Article d'exemple.",
      [
        paragraph("On croit progresser en enchaînant les parties. Au bout de deux heures, on répète surtout ses erreurs."),
        heading("Une pause toutes les heures"),
        paragraph("Cinq minutes debout, loin de l'écran. Les yeux se reposent, les épaules descendent, et la partie suivante repart de zéro."),
        quote("Savoir poser sa manette, c'est déjà jouer."),
      ]],
    ["preparer-son-stream-exemple", "Premier stream : la liste avant d'appuyer sur « Démarrer »", "es-setup", 19,
      "Le son, la lumière, le titre : ce qu'il faut vérifier avant de passer en direct. Article d'exemple.",
      [
        paragraph("Un bon direct tient à peu de choses. Voici la liste à garder près du clavier."),
        list("Le micro d'abord : on pardonne une image moyenne, jamais un mauvais son", "Une lumière devant soi, pas derrière", "Un titre clair, avec le nom du jeu"),
        paragraph("Et si personne ne vient le premier soir, recommencez le lendemain à la même heure."),
      ]],
  ],
};

const GALLERY = {
  FOOTBALL: [
    ["fb-night", "Le ballon avant le coup d'envoi"], ["fb-net", "Au fond du filet"], ["fb-tunnel", "L'entrée des joueurs"], ["fb-locker", "Le vestiaire, une heure avant"],
    ["fb-cones", "Matin d'entraînement"], ["fb-corner", "Le poteau de corner"], ["fb-board", "Les consignes du soir"], ["fb-stadium", "Une nuit de match"],
  ],
  ESPORT: [
    ["es-arena", "La grande scène"], ["es-pad", "Prêt à jouer"], ["es-screen", "Séance du soir"], ["es-keyboard", "Les touches qui comptent"],
    ["es-headset", "Le casque, entre deux parties"], ["es-duel", "Face à face"], ["es-setup", "Un poste de jeu"], ["es-team", "La photo d'équipe"],
  ],
};

// Image de chaque chapitre des deux histoires, affichée en grand au début de son contenu.
export const EXAMPLE_CHAPTERS = {
  football: { origins: "fb-team", competition: "fb-stadium", join: "fb-tunnel" },
  esport: { origins: "es-team", competition: "es-arena", join: "es-screen" },
};

// now : date de référence, les matchs s'étalent autour. has : dit si un fichier est dans la
// médiathèque. Renvoie [{ slug, rows }], dans l'ordre où les insérer.
export function exampleContent(now = new Date(), has = () => false) {
  const media = (name) => {
    const id = exampleMediaId(name);
    return has(id) ? id : null;
  };
  // Date à tant de jours d'ici, à l'heure du club.
  const at = (days, hour = "12:00") =>
    zonedToUtc(`${utcToZoned(new Date(now.getTime() + days * DAY), DEFAULT_TIME_ZONE).slice(0, 10)}T${hour}`, DEFAULT_TIME_ZONE);
  const year = Number(utcToZoned(now, DEFAULT_TIME_ZONE).slice(0, 4));
  const start = Number(utcToZoned(now, DEFAULT_TIME_ZONE).slice(5, 7)) >= 7 ? year : year - 1;
  const season = (back = 0) => `${start - back}-${start - back + 1}`;

  const match = (team, key, days, hour, opponent, values) => ({
    id: idOf("match", team, key),
    team,
    opponentName: `Adversaire exemple ${opponent}`,
    opponentLogoId: media(`crest-${team === "FOOTBALL" ? "fb" : "es"}-${opponent.toLowerCase()}`),
    startsAt: at(days, hour),
    season: season(),
    ...values,
  });
  const played = (scoreFor, scoreAgainst, summary, ...details) => ({ status: "FINISHED", scoreFor, scoreAgainst, summary, details });
  const league = (round, isHome = true) => ({ competition: COMPETITION, round, isHome, venue: isHome ? "Stade exemple" : "Terrain exemple" });
  const cup = (tournament, game, round, venue = "En ligne") => ({ tournamentId: `example-tournament-${tournament}`, gameId: `example-game-${game}`, round, venue });
  const pseudo = (index) => `example-player-esport-${index}`;

  return [
    {
      slug: "games",
      rows: GAMES.map(([key, name, description]) => ({ id: `example-game-${key}`, slug: `${key}-exemple`, name, description, coverId: media(`cover-${key}`) })),
    },
    {
      slug: "players",
      rows: [
        ...FOOTBALL_PLAYERS.map(([role, bio, ...stats], index) => ({
          id: idOf("player", "FOOTBALL", index + 1), team: "FOOTBALL", name: `Joueur exemple ${index + 1}`, number: index + 1, role,
          bio, stats: stats.map((stat) => pair(...stat)), isCaptain: index === 9, photoId: media(`fb-${index + 1}`),
        })),
        ...ESPORT_PLAYERS.map(([game, role, bio, ...stats], index) => ({
          id: pseudo(index + 1), team: "ESPORT", name: `Joueur exemple ${index + 1}`, nickname: `Pseudo${index + 1}`, gameId: `example-game-${game}`, role,
          bio, stats: stats.map((stat) => pair(...stat)), isCaptain: index === 4, photoId: media(`es-${index + 1}`),
        })),
      ],
    },
    {
      slug: "staff",
      rows: [
        ["FOOTBALL", 1, "Entraîneur principal", "Il choisit le onze, le système, et le dernier mot avant d'entrer sur le terrain."],
        ["FOOTBALL", 2, "Préparateur physique", "Il gère les charges de travail et les retours de blessure."],
        ["FOOTBALL", 3, "Responsable d'équipe", "Déplacements, matériel, licences : tout passe par lui."],
        ["ESPORT", 1, "Entraîneur", "Il revoit les parties image par image et prépare les adversaires."],
        ["ESPORT", 2, "Responsable d'équipe", "Il inscrit l'équipe aux tournois et organise les séances."],
      ].map(([team, key, role, bio]) => ({
        id: idOf("staff", team, key), team, name: `Membre exemple ${key}`, role, bio, photoId: media(`${team === "FOOTBALL" ? "fbs" : "ess"}-${key}`),
      })),
    },
    {
      slug: "tournaments",
      rows: [
        { key: "league", gameId: "example-game-foot", name: "Ligue exemple", organizer: "Organisateur exemple", startsAt: at(-16, "18:00"), endsAt: at(38, "22:00"), location: "En ligne", status: "ONGOING" },
        { key: "cards", gameId: "example-game-cards", name: "Open de cartes exemple", organizer: "Organisateur exemple", startsAt: at(24, "10:00"), endsAt: at(26, "20:00"), location: "Salle exemple", status: "UPCOMING" },
        { key: "arena", gameId: "example-game-arena", name: "Nuit de l'arène exemple", organizer: "Organisateur exemple", startsAt: at(52, "20:00"), endsAt: at(53, "04:00"), location: "Salle exemple", status: "UPCOMING" },
        { key: "cup", gameId: "example-game-cards", name: "Coupe exemple", organizer: "Organisateur exemple", startsAt: at(-44, "10:00"), endsAt: at(-42, "20:00"), location: "En ligne", status: "FINISHED", result: "Vainqueur" },
        { key: "trophy", gameId: "example-game-arena", name: "Trophée de l'arène exemple", organizer: "Organisateur exemple", startsAt: at(-80, "14:00"), endsAt: at(-79, "22:00"), location: "Salle exemple", status: "FINISHED", result: "3e place" },
      ].map(({ key, ...row }) => ({ id: `example-tournament-${key}`, ...row })),
    },
    {
      slug: "matches",
      rows: [
        match("FOOTBALL", 1, 12, "15:30", "A", league("Journée 10")),
        match("FOOTBALL", 2, 19, "16:00", "C", league("Journée 11", false)),
        match("FOOTBALL", 3, 33, "15:30", "D", { ...league("Quart de finale"), competition: "Coupe exemple" }),
        match("FOOTBALL", 4, 47, "15:30", "E", league("Journée 12")),
        match("FOOTBALL", 5, -4, "15:30", "B", { ...league("Journée 9"), ...played(3, 1, "Menés dès le premier quart d'heure, l'équipe renverse le match après la pause. Résumé d'exemple.", pair("Buts", "Joueur exemple 9 (2), Joueur exemple 10"), pair("Passes décisives", "Joueur exemple 7, Joueur exemple 8")) }),
        match("FOOTBALL", 6, -11, "16:00", "E", { ...league("Journée 8", false), ...played(0, 0, "Un point pris à l'extérieur, dans un match fermé. Résumé d'exemple.", pair("Arrêts", "Joueur exemple 1 (6)")) }),
        match("FOOTBALL", 7, -18, "15:30", "D", { ...league("Journée 7"), ...played(2, 0, "Un but par mi-temps et peu de frayeurs. Résumé d'exemple.", pair("Buts", "Joueur exemple 7, Joueur exemple 4")) }),
        match("FOOTBALL", 8, -25, "16:00", "A", { ...league("Journée 6", false), ...played(1, 2, "Une défaite dans les dernières minutes, face au premier. Résumé d'exemple.", pair("But", "Joueur exemple 10")) }),
        match("ESPORT", 1, 9, "20:00", "A", cup("league", "foot", "Journée 4")),
        match("ESPORT", 2, 24, "14:00", "B", cup("cards", "cards", "Premier tour", "Salle exemple")),
        match("ESPORT", 3, 37, "20:30", "C", cup("league", "foot", "Journée 5")),
        match("ESPORT", 4, -2, "20:00", "B", { ...cup("league", "foot", "Journée 3"), ...played(4, 2, "Deux buts d'avance et une fin de match tranquille. Résumé d'exemple.", pair("Joueur du match", "Pseudo1")) }),
        match("ESPORT", 5, -9, "20:00", "C", { ...cup("league", "foot", "Journée 2"), ...played(1, 3, "Une soirée sans réussite. Résumé d'exemple.", pair("But", "Pseudo1")) }),
        match("ESPORT", 6, -42, "18:00", "A", { ...cup("cup", "cards", "Finale"), ...played(3, 2, "Une finale en cinq manches, gagnée sur la dernière carte. Résumé d'exemple.", pair("Joueur du match", "Pseudo3")) }),
        match("ESPORT", 7, -43, "17:00", "C", { ...cup("cup", "cards", "Demi-finale"), ...played(3, 0, "Trois manches, trois victoires. Résumé d'exemple.", pair("Joueur du match", "Pseudo4")) }),
      ],
    },
    {
      slug: "standings",
      rows: [
        ["Équipe exemple A", "a", 7, 1, 1, 21, 8],
        ["Royal FC", null, 6, 2, 1, 19, 7],
        ["Équipe exemple E", "e", 4, 3, 2, 14, 11],
        ["Équipe exemple C", "c", 3, 2, 4, 12, 15],
        ["Équipe exemple B", "b", 2, 1, 6, 9, 18],
        ["Équipe exemple D", "d", 0, 1, 8, 5, 21],
      ].map(([teamName, crest, won, drawn, lost, goalsFor, goalsAgainst], index) => ({
        id: `example-standing-${index + 1}`, competition: COMPETITION, season: season(), rank: index + 1, teamName, isClub: !crest, logoId: crest && media(`crest-fb-${crest}`),
        played: won + drawn + lost, won, drawn, lost, goalsFor, goalsAgainst, points: won * 3 + drawn,
      })),
    },
    {
      slug: "trophies",
      rows: [
        ["FOOTBALL", 1, "Coupe exemple", "Vainqueur", 1, "Une finale gagnée au bout des prolongations. Texte d'exemple."],
        ["FOOTBALL", 2, "Championnat exemple", "Deuxième place", 2, "Trois points de retard à l'arrivée, et l'envie de revenir. Texte d'exemple."],
        ["FOOTBALL", 3, "Tournoi exemple", "Troisième place", 3, "Le premier podium de l'équipe. Texte d'exemple."],
        ["ESPORT", 1, "Coupe exemple", "Vainqueur", 0, "Cinq manches en finale, la dernière au meilleur moment. Texte d'exemple."],
        ["ESPORT", 2, "Ligue exemple", "Champion", 1, "Première place après dix journées. Texte d'exemple."],
        ["ESPORT", 3, "Trophée de l'arène exemple", "3e place", 1, "Le dernier trio en jeu. Texte d'exemple."],
      ].map(([team, key, title, result, back, description]) => ({
        id: idOf("trophy", team, key), team, title, result, season: season(back), description, imageId: media(`${team === "FOOTBALL" ? "fb" : "es"}-trophy-${key}`),
      })),
    },
    {
      slug: "streams",
      rows: [
        { id: "example-stream-1", platform: "TWITCH", url: "https://www.twitch.tv/twitch", title: "Soirée exemple en direct", startsAt: at(9, "19:30"), playerId: pseudo(1), gameId: "example-game-foot" },
        { id: "example-stream-2", platform: "YOUTUBE", url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", title: "Débrief exemple de la semaine", startsAt: at(16, "18:00"), playerId: null, gameId: null },
        { id: "example-stream-3", platform: "TWITCH", url: "https://www.twitch.tv/twitch", title: "Chaîne exemple de Pseudo3", startsAt: null, playerId: pseudo(3), gameId: "example-game-cards" },
        { id: "example-stream-4", platform: "YOUTUBE", url: "https://www.youtube.com/@YouTube", title: "Chaîne exemple de l'équipe", startsAt: null, playerId: null, gameId: null },
      ],
    },
    {
      slug: "clips",
      rows: [
        ["foot", "Le but de la dernière seconde (exemple)", 1],
        ["cards", "La carte gardée pour la fin (exemple)", 3],
        ["arena", "Derniers debout (exemple)", 5],
      ].map(([game, title, player], index) => ({
        id: `example-clip-${index + 1}`, title, videoId: media(`clip-${game}`), url: media(`clip-${game}`) ? null : "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        posterId: media(`poster-${game}`), playerId: pseudo(player), gameId: `example-game-${game}`,
      })),
    },
    {
      slug: "news",
      rows: Object.entries(NEWS).flatMap(([team, articles]) =>
        articles.map(([slug, title, cover, days, excerpt, content], index) => ({
          id: idOf("article", team, index + 1), team, slug, title, excerpt, coverId: media(cover), displayDate: at(-days, "09:00"),
          body: doc(paragraph(NOTE), ...content),
        })),
      ),
    },
    {
      slug: "gallery",
      // Une photo de la galerie n'existe pas sans son fichier.
      rows: Object.entries(GALLERY).flatMap(([team, pictures]) =>
        pictures
          .filter(([name]) => media(name))
          .map(([name, caption], index) => ({ id: idOf("gallery", team, name), team, mediaId: media(name), caption: `${caption} (exemple)`, takenAt: at(-3 - index * 6) })),
      ),
    },
    {
      slug: "recruitment",
      rows: [
        ["FOOTBALL", "keeper", "Gardien de but", "Équipe première", 45, "Nous cherchons un gardien pour compléter l'effectif. Deux séances par semaine, un match le week-end. Offre d'exemple.", "Une première expérience en club\nDisponible en soirée\nL'envie de parler sur un terrain"],
        ["FOOTBALL", "coach", "Entraîneur des jeunes", "Staff", null, "Vous aimez transmettre ? Prenez en main un groupe et faites-le grandir. Offre d'exemple.", "De la patience et de la régularité\nUn diplôme est un plus, pas une obligation"],
        ["FOOTBALL", "volunteer", "Bénévole les jours de match", "Organisation", null, "Accueil, matériel, buvette, photos : il y a toujours une place pour aider. Offre d'exemple.", "Libre au moins un week-end par mois"],
        ["ESPORT", "arena", "Joueur Arène exemple", "Troisième joueur", 40, "L'équipe cherche son troisième joueur pour la saison. Essai en ligne, puis une soirée avec le groupe. Offre d'exemple.", "Bonne communication vocale\nTrois soirs par semaine", "arena"],
        ["ESPORT", "editor", "Monteur vidéo", "Création", null, "Transformer nos parties en clips courts, avec du rythme. Offre d'exemple.", "Maîtrise d'un logiciel de montage\nUn lien vers deux ou trois vidéos"],
      ].map(([team, key, title, role, days, description, requirements, game]) => ({
        id: idOf("offer", team, key), team, title: `${title} (exemple)`.replace("exemple (exemple)", "exemple"), role, description, requirements, closesAt: days ? at(days, "23:59") : null, gameId: game ? `example-game-${game}` : null,
      })),
    },
    {
      slug: "sponsors",
      rows: [["MAIN", null], ["OFFICIAL", null], ["OFFICIAL", "FOOTBALL"], ["OFFICIAL", "ESPORT"], ["PARTNER", null], ["PARTNER", null]].map(([tier, team], index) => ({
        id: `example-sponsor-${index + 1}`, name: `Sponsor exemple ${index + 1}`, tier, team, logoId: media(`sponsor-${index + 1}`),
      })),
    },
  ];
}

// Les contenus concernés, dans l'ordre où les insérer.
export const EXAMPLE_SLUGS = exampleContent().map(({ slug }) => slug);
