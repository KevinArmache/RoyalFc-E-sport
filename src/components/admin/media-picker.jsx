"use client";

import { useState, useTransition } from "react";
import { listMediaAction } from "@/actions/media";
import { MediaThumb } from "@/components/admin/media-thumb";
import { UploadButton } from "@/components/admin/upload-button";
import { useAdminForm } from "@/components/admin/form-context";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { PendingDots } from "@/components/ui/pending-dots";

// Fenêtre de choix dans la médiathèque. children : le bouton qui l'ouvre.
export function MediaPicker({ kind = "IMAGE", onPick, children }) {
  const { canUpload } = useAdminForm();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();

  function change(next) {
    setOpen(next);
    if (next) startTransition(async () => setResult(await listMediaAction(kind)));
  }

  function pick(media) {
    onPick(media);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent title={kind === "VIDEO" ? "Choisir une vidéo" : "Choisir une image"}>
        <div className="flex flex-col gap-5">
          <UploadButton kind={kind} enabled={canUpload} onUploaded={([media]) => pick(media)} />
          {result?.message && <Notice tone="error">{result.message}</Notice>}
          {pending && !result && <p className="flex items-center gap-2 text-sm text-muted-foreground"><PendingDots /> Chargement</p>}
          {result?.medias?.length === 0 && (
            <p className="text-sm text-muted-foreground">La médiathèque est encore vide.</p>
          )}
          {result?.medias?.length > 0 && (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
              {result.medias.map((media) => (
                <li key={media.id}>
                  <button
                    type="button"
                    onClick={() => pick(media)}
                    aria-label={`Choisir ${media.alt || "ce fichier"}`}
                    className="block w-full rounded-md transition-transform active:scale-95"
                  >
                    <MediaThumb media={media} className="aspect-square w-full hover:ring-2 hover:ring-primary" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
