"use client";

import { WifiOffIcon } from "lucide-react";
import { useOffline } from "next/offline";

// Bandeau des coupures de réseau. Pendant ce temps, Next garde en attente les pages demandées et
// les formulaires envoyés, puis les relance (option useOffline de next.config.mjs).
export function OfflineNotice() {
  const offline = useOffline();

  // Le conteneur reste en place : un lecteur d'écran n'annonce que ce qui y apparaît.
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex justify-center px-5"
      style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}
    >
      {offline && (
        <p className="flex animate-rise-in items-center gap-2 rounded-full border border-border bg-popover px-4 py-2.5 text-sm font-semibold text-popover-foreground shadow-card">
          <WifiOffIcon aria-hidden="true" className="size-4 shrink-0" />
          Pas de réseau. La page reprendra dès son retour.
        </p>
      )}
    </div>
  );
}
