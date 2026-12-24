import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { MediaDialog } from "@/components/team/media-dialog";
import { labelOf, ratioOf } from "@/lib/media";
import { videoPlayer } from "@/lib/video";

const ICONS = {
  close: <XIcon aria-hidden="true" className="size-5" />,
  previous: <ChevronLeftIcon aria-hidden="true" className="size-6" />,
  next: <ChevronRightIcon aria-hidden="true" className="size-6" />,
};

// Vignettes qui s'ouvrent en plein écran. children : un <ul> avec une vignette par élément, dans le même
// ordre, et dans chacune un bouton data-open. items : voir lib/media.js. Tout ce que le serveur sait
// déjà est préparé ici : le navigateur ne reçoit que de quoi ouvrir et faire glisser.
export function MediaViewer({ team, label, items, children }) {
  const slides = items.map((item) => ({
    id: item.id,
    label: labelOf(item),
    caption: item.caption,
    date: item.date,
    ratio: ratioOf(item),
    embed: item.embed ? videoPlayer(item.embed).src : null,
    video: !item.embed && item.media?.kind === "VIDEO" ? { src: item.media.url, poster: item.media.posterUrl } : null,
  }));

  return (
    <MediaDialog team={team} label={label} slides={slides} icons={ICONS}>
      {children}
    </MediaDialog>
  );
}
