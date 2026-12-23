// Les menus du site et leurs liens de départ.

import { f } from "@/cms/fields";

export const MENUS = {
  football: {
    label: "Menu football",
    items: [
      ["Équipe", "/football/squad"],
      ["Matchs", "/football/fixtures"],
      ["Classement", "/football/standings"],
      ["Palmarès", "/football/honours"],
      ["Actualités", "/football/news"],
      ["Rejoindre", "/football/join"],
    ],
  },
  esport: {
    label: "Menu e-sport",
    items: [
      ["Joueurs", "/esport/players"],
      ["Tournois", "/esport/tournaments"],
      ["Streams", "/esport/streams"],
      ["Palmarès", "/esport/honours"],
      ["Actualités", "/esport/news"],
      ["Rejoindre", "/esport/join"],
    ],
  },
  footer: {
    label: "Pied de page",
    items: [
      ["Choisir une équipe", "/"],
      ["Football", "/football"],
      ["E-sport", "/esport"],
      ["Sponsors", "/sponsors"],
      ["Contact", "/contact"],
      ["Confidentialité", "/privacy"],
    ],
  },
};

export const getMenuDefinition = (menu) => (Object.hasOwn(MENUS, menu) ? MENUS[menu] : null);

export const defaultMenuItems = (menu) =>
  MENUS[menu].items.map(([label, href], position) => ({
    id: `${menu}-${position}`,
    menu,
    label,
    href,
    position,
    visible: true,
    newTab: false,
  }));

export const MENU_ITEM_FIELDS = [
  f.text("label", "Texte du lien", { required: true, max: 40 }),
  f.link("href", "Destination", { required: true, hint: "Une page (/football), une partie de page (/football#join) ou une adresse complète." }),
  f.boolean("visible", "Affiché sur le site", { initial: true }),
  f.boolean("newTab", "Ouvrir dans un nouvel onglet"),
];
