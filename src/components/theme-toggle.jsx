import { MoonIcon, SunIcon } from "lucide-react";
import { ThemeButton } from "@/components/theme-button";

// Bascule clair/sombre. Le choix est retenu séparément pour le football, l'e-sport et le
// dashboard (voir lib/theme.js).
export function ThemeToggle() {
  return (
    <ThemeButton>
      <MoonIcon
        aria-hidden="true"
        className="block size-5 transition-transform duration-500 ease-spring group-hover:-rotate-[24deg] dark:hidden"
      />
      <SunIcon
        aria-hidden="true"
        className="hidden size-5 transition-transform duration-700 ease-expo group-hover:rotate-90 dark:block"
      />
    </ThemeButton>
  );
}
