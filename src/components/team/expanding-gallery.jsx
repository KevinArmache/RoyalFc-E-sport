"use client";

import { useState } from "react";
import { CmsImage } from "@/components/team/cms-image";
import { cn } from "@/lib/utils";

// Images côte à côte (l'une sous l'autre sur téléphone) : celle que l'on touche ou survole s'ouvre,
// les autres se serrent. D'après « Fluid Expanding Grid » (21st.dev, 0xUrvish), sans bibliothèque.
export function ExpandingGallery({ pictures }) {
  const [openId, setOpenId] = useState(pictures[0].id);

  return (
    <ul className="flex h-[36rem] flex-col gap-2 sm:gap-3 md:h-[min(72svh,40rem)] md:flex-row">
      {pictures.map(({ id, media, caption }) => {
        const open = id === openId;
        const label = caption || media.alt || "Photo de l'équipe";
        return (
          <li
            key={id}
            className="min-h-0 min-w-0 basis-0 transition-[flex-grow] duration-700 ease-expo"
            style={{ flexGrow: open ? 6 : 1 }}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-label={label}
              onClick={() => setOpenId(id)}
              onMouseEnter={() => setOpenId(id)}
              className="group relative block size-full overflow-hidden rounded-lg bg-surface-strong text-left"
            >
              <CmsImage
                media={media}
                alt=""
                sizes="(min-width: 768px) 60vw, 100vw"
                className={cn(
                  "absolute inset-0 size-full object-cover transition duration-700 ease-expo",
                  open ? "scale-100 grayscale-0" : "scale-110 grayscale",
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-5 pt-16 text-lg leading-tight font-bold text-balance text-white transition duration-500 sm:p-6 sm:pt-20 sm:text-2xl",
                  open && caption ? "translate-y-0 opacity-100 delay-200" : "translate-y-3 opacity-0",
                )}
              >
                {caption}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
