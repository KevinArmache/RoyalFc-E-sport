import { clsx } from "clsx";

// Lecteur de YouTube, Twitch, Kick, TikTok ou Facebook. À n'afficher qu'après un appui : c'est à ce
// moment que le service reçoit la visite. src : adresse donnée par videoPlayer.
export function VideoEmbed({ src, className, ...props }) {
  return (
    <iframe
      // Twitch veut le domaine de la page, que seul le navigateur connaît.
      src={src.replace("parent=localhost", `parent=${window.location.hostname}`)}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className={clsx("border-0 bg-black", className)}
      {...props}
    />
  );
}
