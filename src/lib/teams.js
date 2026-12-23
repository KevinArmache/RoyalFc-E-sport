// Les deux équipes du club, telles qu'affichées sur le site.
export const TEAMS = {
  football: {
    id: "football",
    href: "/football",
    label: "Football",
    name: "Royal FC Football",
    logo: {
      light: { src: "/logos/football.svg", width: 784, height: 979 },
      dark: { src: "/logos/football-dark.svg", width: 784, height: 979 },
    },
  },
  esport: {
    id: "esport",
    href: "/esport",
    label: "E-sport",
    name: "Royal FC E-sport",
    logo: {
      light: { src: "/logos/esport-light.svg", width: 720, height: 865 },
      dark: { src: "/logos/esport.svg", width: 694, height: 839 },
    },
  },
};

export const otherTeam = (id) => (id === "football" ? TEAMS.esport : TEAMS.football);
