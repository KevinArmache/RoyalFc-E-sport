import { StaticImage } from "@/components/static-image";

// Image de la médiathèque. Les dimensions enregistrées réservent sa place dans la page.
export function CmsImage({ media, alt, ...props }) {
  return (
    <StaticImage
      src={media.url}
      alt={alt ?? media.alt}
      width={media.width ?? 1200}
      height={media.height ?? 900}
      unoptimized={media.mimeType === "image/svg+xml"}
      {...props}
    />
  );
}
