"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, PlusIcon, SearchIcon } from "lucide-react";
import { publishAllAction, reorderAction } from "@/actions/content";
import { ActionButton } from "@/components/admin/action-button";
import { MediaThumb } from "@/components/admin/media-thumb";
import { SortableList } from "@/components/admin/sortable-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TEAM_OPTIONS } from "@/cms/fields";
import { cn } from "@/lib/utils";

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Liste d'une collection : onglets par équipe, recherche, ordre à la main.
export function ContentList({ slug, label, addLabel, byTeam, sortable, withImage, items, initialTeam }) {
  const [team, setTeam] = useState(initialTeam);
  const [query, setQuery] = useState("");

  const inTeam = byTeam ? items.filter((item) => item.team === team) : items;
  const search = plain(query.trim());
  const shown = search ? inTeam.filter((item) => plain(`${item.title} ${item.detail ?? ""}`).includes(search)) : inTeam;
  const pending = items.filter((item) => item.hasChanges).length;
  const base = `/admin/${slug}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild>
          <Link href={byTeam ? `${base}/new?team=${team}` : `${base}/new`}>
            <PlusIcon aria-hidden="true" />
            {addLabel}
          </Link>
        </Button>
        {pending > 0 && (
          <ActionButton variant="outline" action={() => publishAllAction(slug)}>
            Tout publier ({pending})
          </ActionButton>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {byTeam && (
          <div role="group" aria-label="Équipe" className="grid grid-cols-2 rounded-md border border-border bg-surface p-1">
            {TEAM_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={team === option.value}
                onClick={() => setTeam(option.value)}
                className={cn(
                  "min-h-10 rounded-[0.55rem] px-4 text-sm font-semibold transition-colors",
                  team === option.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label} ({items.filter((item) => item.team === option.value).length})
              </button>
            ))}
          </div>
        )}
        {inTeam.length > 5 && (
          <div className="relative flex-1">
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label={`Rechercher dans ${label}`} placeholder="Rechercher" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-10" />
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
          {search ? "Aucun résultat." : "Rien ici pour l'instant."}
        </p>
      ) : (
        <SortableList
          items={shown}
          disabled={!sortable || Boolean(search)}
          onReorder={(ids) => reorderAction(slug, ids)}
          renderItem={(item) => <Row item={item} href={`${base}/${item.id}`} withImage={withImage} />}
        />
      )}
    </div>
  );
}

function Row({ item, href, withImage }) {
  return (
    <Link href={href} className="group flex min-h-16 items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-surface">
      {withImage && <MediaThumb media={item.image} sizes="48px" className="size-12 shrink-0" />}
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <span className="min-w-0">
          <span className="line-clamp-2 font-semibold break-words">{item.title}</span>
          {item.detail && <span className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">{item.detail}</span>}
        </span>
        <span className="flex shrink-0 flex-wrap gap-1.5">
          <StatusBadge row={item} />
        </span>
      </span>
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
