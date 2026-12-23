"use client";

import { useState, useTransition } from "react";
import { deleteMediaAction, updateMediaAction } from "@/actions/media";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MediaThumb } from "@/components/admin/media-thumb";
import { notify } from "@/components/admin/notify";
import { UploadButton } from "@/components/admin/upload-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatSize } from "@/cms/media-rules";

export function MediaLibrary({ medias, canUpload }) {
  const [openId, setOpenId] = useState(null);
  const selected = medias.find(({ id }) => id === openId);

  return (
    <div className="flex flex-col gap-5">
      <UploadButton multiple enabled={canUpload} label="Envoyer des fichiers" />
      {medias.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
          La médiathèque est encore vide.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6">
          {medias.map((media) => (
            <li key={media.id}>
              <button type="button" onClick={() => setOpenId(media.id)} className="group block w-full rounded-md text-left transition-transform active:scale-[0.98]">
                <MediaThumb media={media} sizes="(min-width: 768px) 200px, 45vw" className="aspect-square w-full group-hover:ring-2 group-hover:ring-primary" />
                <span className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="truncate">{media.alt || "Sans description"}</span>
                  <span className="shrink-0">{formatSize(media.size)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setOpenId(null)}>
        {selected && (
          <DialogContent title="Fichier">
            <MediaDetails key={selected.id} media={selected} onDeleted={() => setOpenId(null)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function MediaDetails({ media, onDeleted }) {
  const [alt, setAlt] = useState(media.alt);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => notify(await updateMediaAction(media.id, alt)));
      }}
    >
      {media.kind === "VIDEO" ? (
        <video src={media.url} controls preload="metadata" className="max-h-[50dvh] w-full rounded-md bg-black" />
      ) : (
        <MediaThumb media={media} fit="contain" sizes="(min-width: 768px) 700px, 90vw" className="h-[40dvh] w-full" />
      )}
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge variant="secondary">{media.mimeType.split("/")[1].replace("+xml", "")}</Badge>
        {formatSize(media.size)}
        {media.width && ` · ${media.width} × ${media.height} px`}
      </p>
      <Field label="Description" hint="Lue par les personnes qui ne voient pas l'image, et par Google. Décrivez ce qu'elle montre.">
        {(field) => <Input {...field} value={alt} maxLength={200} onChange={(event) => setAlt(event.target.value)} />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending} aria-busy={pending}>
          Enregistrer
        </Button>
        <ConfirmButton
          action={async () => {
            const result = await deleteMediaAction(media.id);
            if (result.success) onDeleted();
            return result;
          }}
          title="Supprimer ce fichier ?"
          description="Il est effacé pour de bon. Un fichier encore utilisé sur le site ne peut pas l'être."
          confirmLabel="Supprimer"
          variant="ghost"
          className="text-destructive"
        >
          Supprimer
        </ConfirmButton>
      </div>
    </form>
  );
}
