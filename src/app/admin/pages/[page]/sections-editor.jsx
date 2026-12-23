"use client";

import { useState } from "react";
import { ChevronDownIcon, EyeIcon, EyeOffIcon, PlusIcon } from "lucide-react";
import { discardAction, publishAllAction } from "@/actions/content";
import {
  addSectionAction, deleteSectionAction, reorderSectionsAction, saveSectionAction, setSectionVisibleAction,
} from "@/actions/site";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RecordForm } from "@/components/admin/record-form";
import { SortableList } from "@/components/admin/sortable-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { SECTION_TYPES } from "@/cms/pages";
import { cn } from "@/lib/utils";

// Sections d'une page. Une seule est ouverte à la fois. fixed : ni ajout ni ordre à changer.
export function SectionsEditor({ page, sections, fixed, context }) {
  const [openId, setOpenId] = useState(fixed ? sections[0].id : null);
  const pending = sections.some(({ hasChanges }) => hasChanges);

  return (
    <div className="flex flex-col gap-4">
      <SortableList
        items={sections}
        disabled={fixed}
        onReorder={(ids) => reorderSectionsAction(page, ids)}
        renderItem={(section) => (
          <Section
            page={page}
            section={section}
            fixed={fixed}
            context={context}
            open={openId === section.id}
            onToggle={() => setOpenId(openId === section.id ? null : section.id)}
          />
        )}
      />
      <div className="flex flex-wrap gap-2">
        {!fixed && (
          <ActionButton variant="outline" action={() => addSectionAction(page)}>
            <PlusIcon aria-hidden="true" />
            Ajouter un bloc libre
          </ActionButton>
        )}
        {pending && (
          <ActionButton action={() => publishAllAction("pages")}>Publier toutes les pages</ActionButton>
        )}
      </div>
    </div>
  );
}

function Section({ page, section, fixed, open, onToggle, context }) {
  const { id, type, visible, title, values, updatedAt, hasChanges } = section;
  const { label, fields, free } = SECTION_TYPES[type];

  return (
    <div className={cn("transition-opacity", !visible && !open && "opacity-60")}>
      <div className="flex items-center gap-1 pr-1">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`section-${id}`}
          onClick={onToggle}
          className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-2.5 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <span className="min-w-0">
              <span className="block font-semibold">{label}</span>
              <span className="line-clamp-1 text-sm break-words text-muted-foreground">{title}</span>
            </span>
            <span className="flex shrink-0 gap-1.5">
              <StatusBadge row={section} />
            </span>
          </span>
          <ChevronDownIcon aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-300", open && "rotate-180")} />
        </button>
        {!fixed && (
          <ActionButton
            variant="ghost"
            size="icon"
            aria-label={visible ? `Masquer « ${label} »` : `Afficher « ${label} »`}
            title={visible ? "Masquer" : "Afficher"}
            action={() => setSectionVisibleAction(page, id, !visible)}
          >
            {visible ? <EyeIcon aria-hidden="true" /> : <EyeOffIcon aria-hidden="true" />}
          </ActionButton>
        )}
      </div>

      {/* Reste monté une fois fermé : une saisie en cours n'est pas perdue. */}
      <div id={`section-${id}`} hidden={!open} className="border-t border-border p-4 sm:p-5">
        <RecordForm
          compact
          groups={[{ fields }]}
          values={values}
          updatedAt={updatedAt}
          context={context}
          onSave={(request, data) => saveSectionAction(page, id, request, data)}
        >
          {hasChanges && !free && (
            <ConfirmButton
              action={() => discardAction("pages", id)}
              title="Abandonner les modifications ?"
              description="Cette section redevient identique à ce qui est affiché sur le site."
              confirmLabel="Abandonner"
              variant="ghost"
            >
              Abandonner
            </ConfirmButton>
          )}
          {free && (
            <ConfirmButton
              action={() => deleteSectionAction(id)}
              title="Supprimer ce bloc ?"
              description="Il disparaît du site et du dashboard, sans retour possible."
              confirmLabel="Supprimer"
              variant="ghost"
              className="text-destructive"
            >
              Supprimer
            </ConfirmButton>
          )}
        </RecordForm>
      </div>
    </div>
  );
}
