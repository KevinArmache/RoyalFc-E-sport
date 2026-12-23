"use client";

import { Toaster as Sonner } from "sonner";

// Confirmations du dashboard, aux couleurs de la page (variables de globals.css).
function Toaster(props) {
  return (
    <Sonner
      position="bottom-center"
      style={{
        "--normal-bg": "var(--surface)",
        "--normal-text": "var(--foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "0.75rem",
        fontFamily: "inherit",
      }}
      {...props}
    />
  );
}

export { Toaster };
