"use client";

import { useRef } from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

// Texte à transmettre, avec son bouton de copie.
export function CopyField({ label, hint, value }) {
  const inputRef = useRef(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Lien copié.");
    } catch {
      // Copie refusée par le navigateur : le texte est sélectionné, prêt à copier à la main.
      inputRef.current?.select();
      toast.error("Copie automatique impossible. Le lien est sélectionné, copiez-le à la main.");
    }
  }

  return (
    <Field label={label} hint={hint}>
      {(field) => (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            {...field}
            ref={inputRef}
            value={value}
            readOnly
            onFocus={(event) => event.target.select()}
            className="font-mono text-sm"
          />
          <Button variant="secondary" onClick={copy}>
            <CopyIcon aria-hidden="true" />
            Copier le lien
          </Button>
        </div>
      )}
    </Field>
  );
}
