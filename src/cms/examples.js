// Contenus d'exemple, tous nommés « exemple » et marqués isExample. Aucun ne décrit une personne,
// un match ou un titre réel. Le dashboard les ajoute en brouillon et les supprime d'un clic.
// Leur identifiant est fixe : les ajouter deux fois ne crée pas de doublon.

const NOTE = "Contenu d'exemple, à remplacer depuis le dashboard.";
const number = (index) => String(index + 1);

const players = (team, count, roles, extra = () => ({})) =>
  Array.from({ length: count }, (_, index) => ({
    id: `example-player-${team.toLowerCase()}-${number(index)}`,
    team,
    name: `Joueur exemple ${number(index)}`,
    role: roles[index % roles.length],
    bio: NOTE,
    ...extra(index),
  }));

export const EXAMPLES = [
  {
    slug: "games",
    rows: ["A", "B"].map((letter) => ({
      id: `example-game-${letter.toLowerCase()}`,
      slug: `jeu-exemple-${letter.toLowerCase()}`,
      name: `Jeu exemple ${letter}`,
      description: NOTE,
    })),
  },
  {
    slug: "players",
    rows: [
      ...players("FOOTBALL", 11, ["Gardien", "Défenseur", "Milieu", "Attaquant"], (index) => ({ number: index + 1 })),
      ...players("ESPORT", 4, ["Rôle exemple"], (index) => ({
        nickname: `Pseudo${number(index)}`,
        gameId: index < 2 ? "example-game-a" : "example-game-b",
      })),
    ],
  },
  {
    slug: "staff",
    rows: ["FOOTBALL", "ESPORT"].map((team) => ({
      id: `example-staff-${team.toLowerCase()}`, team, name: "Membre exemple", role: "Entraîneur", bio: NOTE,
    })),
  },
  {
    slug: "tournaments",
    rows: [{ id: "example-tournament", gameId: "example-game-a", name: "Tournoi exemple", location: "En ligne", status: "UPCOMING" }],
  },
  {
    slug: "matches",
    rows: [
      { id: "example-match-football-1", team: "FOOTBALL", opponentName: "Adversaire exemple A", competition: "Championnat exemple", summary: NOTE },
      { id: "example-match-football-2", team: "FOOTBALL", opponentName: "Adversaire exemple B", competition: "Championnat exemple", isHome: false, summary: NOTE },
      { id: "example-match-esport-1", team: "ESPORT", gameId: "example-game-a", tournamentId: "example-tournament", opponentName: "Adversaire exemple C", summary: NOTE },
    ],
  },
  {
    slug: "standings",
    rows: ["Royal FC", "Équipe exemple A", "Équipe exemple B"].map((teamName, index) => ({
      id: `example-standing-${number(index)}`,
      competition: "Championnat exemple", season: "Exemple", rank: index + 1, teamName, isClub: index === 0,
    })),
  },
  {
    slug: "trophies",
    rows: ["FOOTBALL", "ESPORT"].map((team) => ({
      id: `example-trophy-${team.toLowerCase()}`, team, title: "Trophée exemple", result: "Résultat exemple", description: NOTE,
    })),
  },
  {
    slug: "news",
    rows: ["FOOTBALL", "ESPORT"].map((team) => ({
      id: `example-article-${team.toLowerCase()}`,
      team,
      slug: "actualite-exemple",
      title: "Actualité exemple",
      excerpt: NOTE,
      body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: NOTE }] }] },
    })),
  },
  {
    slug: "recruitment",
    rows: ["FOOTBALL", "ESPORT"].map((team) => ({
      id: `example-offer-${team.toLowerCase()}`, team, title: "Offre exemple", role: "Poste exemple", description: NOTE,
    })),
  },
  {
    slug: "sponsors",
    rows: [{ id: "example-sponsor", name: "Sponsor exemple" }],
  },
];
