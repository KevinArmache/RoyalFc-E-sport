import { videoPlayer } from "@/lib/video";

// Un élément de la galerie ou du mur de clips : { id, media, embed, caption, date, isExample }. media :
// photo, vidéo envoyée ou image d'aperçu. embed : adresse d'une vidéo hébergée ailleurs, lue par son
// propre lecteur.

export const isVideo = ({ media, embed }) => Boolean(embed) || media?.kind === "VIDEO";

export const labelOf = (item) => item.caption || item.media?.alt || (isVideo(item) ? "Vidéo de l'équipe" : "Photo de l'équipe");

// Image d'aperçu, ou null.
export function previewOf({ media }) {
  if (media?.kind !== "VIDEO") return media ?? null;
  return media.posterUrl ? { ...media, url: media.posterUrl } : null;
}

// Largeur divisée par hauteur.
export function ratioOf({ media, embed }) {
  if (embed) return videoPlayer(embed)?.vertical ? 9 / 16 : 16 / 9;
  return media?.width && media.height ? media.width / media.height : 16 / 9;
}
