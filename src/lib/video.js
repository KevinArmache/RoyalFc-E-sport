// Lecteur intégré d'une vidéo ou d'un direct, à partir de l'adresse saisie dans le dashboard. Il n'est
// chargé que si le visiteur appuie sur lecture : avant, aucun de ces services ne sait qu'il est là.

const VIDEO_ID = /^[\w-]{11}$/;
const NAME = /^[\w-]{2,40}$/;

// Chaque service : ses adresses, et le lecteur qu'il propose pour l'une d'elles. path : les parties de
// l'adresse, host : domaine du site, demandé par Twitch.
const SERVICES = [
  {
    service: "YouTube",
    domains: ["youtube.com", "youtube-nocookie.com", "youtu.be"],
    player({ domain, path: [first, second], query }) {
      const id = domain === "youtu.be" ? first : first === "watch" ? query.get("v") : ["shorts", "live", "embed"].includes(first) ? second : null;
      if (VIDEO_ID.test(id ?? "")) return { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`, vertical: first === "shorts" };
      // Le direct d'une chaîne, connue par son identifiant.
      if (first === "channel" && NAME.test(second ?? "")) return { src: `https://www.youtube-nocookie.com/embed/live_stream?channel=${second}&autoplay=1` };
      return null;
    },
  },
  {
    service: "Twitch",
    domains: ["twitch.tv", "clips.twitch.tv"],
    player({ domain, path: [first, second, third], host }) {
      const clip = domain === "clips.twitch.tv" ? first : second === "clip" ? third : null;
      if (clip) return { src: `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clip)}&parent=${host}&autoplay=true` };
      if (first === "videos" && /^\d+$/.test(second ?? "")) return { src: `https://player.twitch.tv/?video=${second}&parent=${host}` };
      return NAME.test(first ?? "") && !second ? { src: `https://player.twitch.tv/?channel=${first}&parent=${host}` } : null;
    },
  },
  {
    service: "Kick",
    domains: ["kick.com"],
    player: ({ path: [first, second] }) => (NAME.test(first ?? "") && !second ? { src: `https://player.kick.com/${first}` } : null),
  },
  {
    service: "TikTok",
    domains: ["tiktok.com"],
    player: ({ path: [, kind, id] }) => (kind === "video" && /^\d+$/.test(id ?? "") ? { src: `https://www.tiktok.com/player/v1/${id}?autoplay=1`, vertical: true } : null),
  },
  {
    service: "Facebook",
    domains: ["facebook.com", "fb.watch"],
    player({ domain, path, href }) {
      if (domain !== "fb.watch" && !path.some((part) => ["videos", "watch", "reel"].includes(part))) return null;
      return { src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&autoplay=true`, vertical: path[0] === "reel" };
    },
  },
];

function read(url) {
  try {
    const { protocol, hostname, pathname, searchParams, href } = new URL(url);
    if (protocol !== "https:" && protocol !== "http:") return null;
    return { domain: hostname.replace(/^(www|m)\./, ""), path: pathname.split("/").filter(Boolean), query: searchParams, href };
  } catch {
    return null;
  }
}

// { service, src, vertical }, ou null si l'adresse n'a pas de lecteur : on la propose alors en lien.
export function videoPlayer(url, host = "localhost") {
  const address = read(url);
  const found = address && SERVICES.find(({ domains }) => domains.includes(address.domain));
  const player = found?.player({ ...address, host });
  return player ? { service: found.service, vertical: false, ...player } : null;
}
