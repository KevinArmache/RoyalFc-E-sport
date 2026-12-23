import { SITE_NAME } from "@/lib/seo";

export default function manifest() {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: "Royal FC",
    description: "Le site de Royal FC : l'équipe de football et l'équipe d'e-sport du club.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "fr",
    dir: "ltr",
    background_color: "#141210",
    theme_color: "#141210",
    categories: ["sports", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
