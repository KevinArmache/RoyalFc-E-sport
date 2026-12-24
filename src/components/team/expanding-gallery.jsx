"use client";

import { useState } from "react";
import { clsx } from "clsx";

// Images côte à côte (l'une sous l'autre sur téléphone) : celle que l'on touche ou survole s'ouvre,
// les autres se serrent. D'après « Fluid Expanding Grid » (21st.dev, 0xUrvish), sans bibliothèque.
// pictures : [{ id, label, caption, image }], image : la photo, déjà prête.
export function ExpandingGallery({ pictures }) {
  const [openId, setOpenId] = useState(pictures[0].id);

  return (
    <ul className="flex h-[36rem] flex-col gap-2 sm:gap-3 md:h-[min(72svh,40rem)] md:flex-row">
      {pictures.map(({ id, label, caption, image }) => {
        const open = id === openId;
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
              {image}
              <span
                aria-hidden="true"
                className={clsx(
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
