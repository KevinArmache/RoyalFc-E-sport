"use client";

import { useOptimistic, useTransition } from "react";
import { deleteInboxAction, setInboxStatusAction } from "@/actions/inbox";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { notify } from "@/components/admin/notify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { isWebUrl } from "@/cms/links";

const STATUS = { NEW: "Nouveau", IN_PROGRESS: "En cours", DONE: "Traité" };

export function InboxItem({ kind, item }) {
  const [pending, startTransition] = useTransition();
  // Affiché dès le choix, sans attendre que la liste se rafraîchisse.
  const [status, setStatus] = useOptimistic(item.status);

  return (
    <li>
      <details className="group rounded-lg border border-border bg-card open:shadow-card">
        <summary className="flex min-h-16 cursor-pointer list-none flex-col gap-2 rounded-lg px-4 py-3 sm:flex-row sm:items-center sm:justify-between [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block font-semibold break-words">{item.title}</span>
            <span className="block text-sm break-words text-muted-foreground">
              {item.name}, {item.date}
            </span>
          </span>
          <span className="flex shrink-0 flex-wrap gap-1.5">
            {item.team && <Badge variant="outline">{item.team}</Badge>}
            {item.guardian && <Badge variant="secondary">Mineur</Badge>}
            <Badge variant={status === "NEW" ? "default" : status === "DONE" ? "success" : "secondary"}>{STATUS[status]}</Badge>
          </span>
        </summary>

        <div className="flex flex-col gap-4 border-t border-border p-4 text-sm">
          <p className="text-base break-words whitespace-pre-line">{item.message}</p>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <Info label="E-mail"><a className="underline underline-offset-4" href={`mailto:${item.email}`}>{item.email}</a></Info>
            {item.phone && <Info label="Téléphone"><a className="underline underline-offset-4" href={`tel:${item.phone}`}>{item.phone}</a></Info>}
            {item.role && <Info label="Poste ou rôle">{item.role}</Info>}
            {item.guardian && <Info label="Représentant légal">{item.guardian}</Info>}
            {item.handledBy && <Info label="Suivi par">{item.handledBy}</Info>}
            {item.links.filter(({ url }) => isWebUrl(url)).map(({ label, url }) => (
              <Info key={url} label={label || "Lien"}>
                <a className="underline underline-offset-4" href={url} target="_blank" rel="noopener noreferrer nofollow">{url}</a>
              </Info>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Suivi"
              className="w-40"
              value={status}
              disabled={pending}
              onChange={(event) => {
                const next = event.target.value;
                startTransition(async () => {
                  setStatus(next);
                  notify(await setInboxStatusAction(kind, item.id, next));
                });
              }}
            >
              {Object.entries(STATUS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
            <Button asChild variant="outline">
              <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.title}`)}`}>Répondre</a>
            </Button>
            <ConfirmButton
              action={() => deleteInboxAction(kind, item.id)}
              title="Supprimer ce message ?"
              description="Il est effacé pour de bon, avec les coordonnées de la personne."
              confirmLabel="Supprimer"
              variant="ghost"
              className="text-destructive"
            >
              Supprimer
            </ConfirmButton>
          </div>
        </div>
      </details>
    </li>
  );
}

function Info({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}
