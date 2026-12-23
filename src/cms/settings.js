// Réglages généraux du site.

import { f } from "@/cms/fields";
import { socialsField } from "@/cms/collections";
import { DEFAULT_TIME_ZONE, isTimeZone } from "@/lib/time-zone";

export const SITE_NAME = "Royal FC & E-sport";

export const SETTINGS_GROUPS = [
  {
    title: "Contact",
    description: "Affiché sur le site et dans les résultats de recherche.",
    fields: [
      f.email("contactEmail", "Adresse e-mail"),
      f.text("phone", "Téléphone", { max: 30 }),
      f.textarea("address", "Adresse", { max: 200 }),
    ],
  },
  {
    title: "Réseaux du club",
    description: "Affichés dans le pied de page.",
    fields: [socialsField("Comptes")],
  },
  {
    title: "Logos",
    description: "Sans image ici, le site garde les logos livrés avec lui. Fond transparent conseillé.",
    fields: [
      f.media("footballLogoId", "Football, sur fond clair"),
      f.media("footballLogoDarkId", "Football, sur fond sombre"),
      f.media("esportLogoLightId", "E-sport, sur fond clair"),
      f.media("esportLogoId", "E-sport, sur fond sombre"),
    ],
  },
  {
    title: "Général",
    fields: [
      f.text("name", "Nom du site", { required: true, max: 60 }),
      f.text("timezone", "Fuseau horaire", {
        required: true,
        max: 40,
        hint: "Pour toutes les dates du site, par exemple Africa/Kinshasa ou Europe/Paris.",
      }),
    ],
  },
];

export const SETTINGS_FIELDS = SETTINGS_GROUPS.flatMap((group) => group.fields);

export const refineSettings = ({ timezone }) =>
  isTimeZone(timezone) ? undefined : { timezone: "Fuseau inconnu. Exemple : Africa/Kinshasa." };

export const DEFAULT_SETTINGS = {
  name: SITE_NAME,
  contactEmail: null,
  phone: null,
  address: null,
  socials: [],
  footballLogoId: null,
  footballLogoDarkId: null,
  esportLogoId: null,
  esportLogoLightId: null,
  timezone: DEFAULT_TIME_ZONE,
};
