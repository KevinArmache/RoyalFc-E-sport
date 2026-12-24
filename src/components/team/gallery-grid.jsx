import { PlayIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { MediaViewer } from "@/components/team/media-viewer";
import { isVideo, labelOf, previewOf, ratioOf } from "@/lib/media";

// Galerie : des rangées de même hauteur, sans recadrer les photos, puis un affichage plein écran que
// l'on fait glisser. items : [{ id, media, caption, date, isExample }].
export function GalleryGrid({ team, items }) {
  return (
    <MediaViewer team={team} items={items} label="Galerie en plein écran">
      <ul className="flex flex-wrap gap-2 [--row:8.5rem] after:grow-[999] after:content-[''] sm:gap-3 sm:[--row:15rem] xl:[--row:20rem]">
        {items.map((item) => {
          const ratio = ratioOf(item);
          const preview = previewOf(item);
          return (
            <li
              key={item.id}
              {...exampleProps(item)}
              {...reveal}
              className="relative max-w-full"
              style={{ flexGrow: ratio, flexBasis: `calc(var(--row) * ${ratio.toFixed(3)})` }}
            >
              <button
                type="button"
                data-open=""
                aria-label={`Agrandir : ${labelOf(item)}`}
                className="group relative block w-full overflow-hidden rounded-md bg-surface-strong sm:rounded-lg"
                style={{ aspectRatio: ratio }}
              >
                {/* Une photo prend ses couleurs en arrivant à l'écran. */}
                {preview && (
                  <CmsImage
                    media={preview}
                    alt=""
                    sizes="(min-width: 1280px) 34rem, (min-width: 640px) 50vw, 60vw"
                    className="absolute inset-0 size-full object-cover grayscale transition-[scale,filter] duration-1000 ease-expo group-hover:scale-105 in-data-revealed:grayscale-0 in-data-revealed:delay-200"
                  />
                )}
                {isVideo(item) && (
                  <span aria-hidden="true" className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-background text-foreground transition-transform duration-500 ease-spring group-hover:scale-110">
                    <PlayIcon className="size-6 fill-current" />
                  </span>
                )}
              </button>
              <ExampleBadge show={item.isExample} className="pointer-events-none absolute top-2 left-2 border-transparent bg-background sm:top-3 sm:left-3" />
            </li>
          );
        })}
      </ul>
    </MediaViewer>
  );
}
