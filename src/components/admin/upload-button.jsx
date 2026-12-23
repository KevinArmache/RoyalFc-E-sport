"use client";

import { useEffect, useRef, useState } from "react";
import { UploadIcon, XIcon } from "lucide-react";
import { useUpload } from "@/components/admin/use-upload";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { acceptOf } from "@/cms/media-rules";

const SLOW_DELAY = 20_000;

// Choix de fichiers et envoi, avec la progression. kind : IMAGE, VIDEO, ou les deux si absent.
export function UploadButton({ kind, multiple, enabled, onUploaded, label = "Envoyer un fichier" }) {
  const inputRef = useRef(null);
  const { uploadFiles, cancel, progress, errors } = useUpload();
  const sending = progress !== null;

  async function change(event) {
    const input = event.currentTarget;
    const medias = await uploadFiles(input.files);
    // Permet de renvoyer le même fichier après une erreur.
    input.value = "";
    if (medias.length > 0) onUploaded?.(medias);
  }

  if (!enabled) {
    return (
      <Notice>
        L&apos;envoi de fichiers s&apos;activera avec la clé BLOB_READ_WRITE_TOKEN de Vercel, dans le fichier .env.local.
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <input ref={inputRef} type="file" accept={acceptOf(kind)} multiple={multiple} onChange={change} className="hidden" tabIndex={-1} />
      {/* Un seul bouton pour envoyer puis annuler : il garde le focus du clavier. */}
      <Button className="self-start" variant={sending ? "outline" : "default"} onClick={sending ? cancel : () => inputRef.current.click()}>
        {sending ? <XIcon aria-hidden="true" /> : <UploadIcon aria-hidden="true" />}
        {sending ? "Annuler l'envoi" : label}
      </Button>
      {sending && (
        <>
          <div className="flex items-center gap-3">
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Envoi" className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-strong">
              <div className="h-full origin-left bg-primary transition-transform duration-300" style={{ transform: `scaleX(${progress / 100})` }} />
            </div>
            <span aria-hidden="true" className="w-12 text-right text-sm font-medium tabular-nums">{progress} %</span>
          </div>
          <SlowNotice key={progress} />
        </>
      )}
      {errors.length > 0 && <Notice tone="error">{errors.join(" ")}</Notice>}
    </div>
  );
}

// Recréé à chaque avancée (key) : n'apparaît que si rien ne bouge. Vercel Blob réessaie tout seul,
// sans le dire, pendant près d'une demi-heure.
function SlowNotice() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SLOW_DELAY);
    return () => clearTimeout(timer);
  }, []);

  if (!shown) return null;
  return <Notice>La connexion est lente ou coupée. L&apos;envoi reprendra tout seul, ou annulez-le pour recommencer plus tard.</Notice>;
}
