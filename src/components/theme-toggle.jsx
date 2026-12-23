"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { saveTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

// Bascule clair/sombre. Le choix est retenu séparément pour le football, l'e-sport et le
// dashboard (voir lib/theme.js).
export function ThemeToggle({ className }) {
  function toggle(event) {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || reducedMotion) {
      saveTheme(next);
      return;
    }

    // Le nouveau thème se dévoile en cercle à partir du bouton.
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add("fx-theme-switch");
    const transition = document.startViewTransition(() => saveTheme(next));

    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 650,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});

    transition.finished.finally(() => root.classList.remove("fx-theme-switch"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Changer de thème"
      title="Changer de thème"
      className={cn(
        "group inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border",
        "text-foreground transition-all duration-200 hover:bg-surface active:scale-90",
        className,
      )}
    >
      <MoonIcon
        aria-hidden="true"
        className="block size-5 transition-transform duration-500 ease-spring group-hover:-rotate-[24deg] dark:hidden"
      />
      <SunIcon
        aria-hidden="true"
        className="hidden size-5 transition-transform duration-700 ease-expo group-hover:rotate-90 dark:block"
      />
    </button>
  );
}
