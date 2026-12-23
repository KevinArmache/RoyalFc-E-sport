import { videoPlayer } from "@/lib/video";

// Un clip tel que l'attend le mur de clips : une vidéo envoyée, un lien lu par son propre lecteur, ou
// à défaut un lien qui s'ouvre dans un nouvel onglet.
export function clipItem({ id, title, url, video, poster, player, game, isExample }) {
  const embed = !video && videoPlayer(url ?? "") ? url : null;
  const picture = poster ?? game?.cover ?? null;
  return {
    id,
    caption: title,
    credit: [player && (player.nickname || player.name), game?.name].filter(Boolean).join(", "),
    isExample,
    media: video ? { ...video, posterUrl: picture?.url ?? video.posterUrl } : picture,
    embed,
    link: video || embed ? null : url,
  };
}
