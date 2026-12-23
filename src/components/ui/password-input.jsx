"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Champ mot de passe avec bascule d'affichage. Le bouton mesure 44 px de côté, la cible
// minimale confortable au doigt.
function PasswordInput({ className, ...props }) {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Masquer le mot de passe" : "Afficher le mot de passe";
  const Icon = visible ? EyeOffIcon : EyeIcon;

  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} className={cn("pr-12", className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={label}
        title={label}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors duration-200 hover:text-foreground active:scale-90"
      >
        <Icon aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}

export { PasswordInput };
