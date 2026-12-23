import Image from "next/image";
import { FilmIcon, ImageOffIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Vignette d'un média. Un logo garde ses proportions sur le fond de la carte.
export function MediaThumb({ media, sizes = "160px", fit = "cover", className }) {
  const src = media?.kind === "VIDEO" ? media.posterUrl : media?.url;
  const Icon = media?.kind === "VIDEO" ? FilmIcon : ImageOffIcon;

  return (
    <span className={cn("relative grid place-items-center overflow-hidden rounded-md bg-surface-strong text-muted-foreground", className)}>
      {src ? (
        <Image
          src={src}
          alt={media.alt || ""}
          fill
          sizes={sizes}
          unoptimized={media.mimeType === "image/svg+xml"}
          className={fit === "contain" ? "object-contain p-2" : "object-cover"}
        />
      ) : (
        <Icon aria-hidden="true" className="size-5" />
      )}
    </span>
  );
}
