"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { appearanceConfig, applyAppearance, syncBrowserBar } from "@/lib/theme";

// Le script du <head> ne s'exécute qu'au premier chargement. Ici, les couleurs suivent chaque
// navigation, avant l'affichage de la nouvelle page.
export function ThemeSync() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    applyAppearance(pathname, appearanceConfig);
    syncBrowserBar();
  }, [pathname]);

  return null;
}
