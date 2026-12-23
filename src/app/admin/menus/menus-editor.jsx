"use client";

import { useState } from "react";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { publishAllAction } from "@/actions/content";
import { deleteMenuItemAction, reorderMenuAction, saveMenuItemAction } from "@/actions/site";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { RecordForm } from "@/components/admin/record-form";
import { SortableList } from "@/components/admin/sortable-list";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { initialValues } from "@/cms/fields";
import { MENU_ITEM_FIELDS } from "@/cms/menus";
import { cn } from "@/lib/utils";

const context = { relations: {}, medias: {}, canUpload: false };
const groups = [{ fields: MENU_ITEM_FIELDS }];

export function MenusEditor({ menus }) {
  // Lien ouvert : son identifiant, ou « new:football » pour un ajout.
  const [openId, setOpenId] = useState(null);
  const pending = menus.some(({ items }) => items.some((item) => item.hasChanges));
  const toggle = (id) => setOpenId((current) => (current === id ? null : id));

  return (
    <div className="flex flex-col gap-6">
      {pending && (
        <ActionButton className="self-start" action={() => publishAllAction("menus")}>
          Publier les menus
        </ActionButton>
      )}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        {menus.map(({ key, label, items }) => (
          <Card key={key} spotlight={false}>
            <CardHeader>
              <CardTitle>{label}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <SortableList
                items={items}
                onReorder={(ids) => reorderMenuAction(key, ids)}
                renderItem={(item) => (
                  <Item menu={key} item={item} open={openId === item.id} onToggle={() => toggle(item.id)} onClose={() => setOpenId(null)} />
                )}
              />
              {openId === `new:${key}` ? (
                <div className="rounded-md border border-border bg-background p-4">
                  <RecordForm
                    compact
                    groups={groups}
                    values={initialValues(MENU_ITEM_FIELDS)}
                    updatedAt={null}
                    context={context}
                    onSave={(request, values) => saveMenuItemAction(key, null, request, values)}
                    onSaved={() => setOpenId(null)}
                  >
                    <Button variant="ghost" onClick={() => setOpenId(null)}>
                      Fermer
                    </Button>
                  </RecordForm>
                </div>
              ) : (
                <Button variant="outline" size="sm" className="self-start" onClick={() => setOpenId(`new:${key}`)}>
                  <PlusIcon aria-hidden="true" />
                  Ajouter un lien
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Item({ menu, item, open, onToggle, onClose }) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-2 text-left"
      >
        <span className={cn("min-w-0 flex-1", !item.visible && "opacity-60")}>
          <span className="block truncate font-semibold">{item.label}</span>
          <span className="block truncate text-xs text-muted-foreground">{item.href}</span>
        </span>
        <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
          <StatusBadge row={item} />
        </span>
        <ChevronDownIcon aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-border p-4">
          <RecordForm
            compact
            groups={groups}
            values={item.values}
            updatedAt={item.updatedAt}
            context={context}
            onSave={(request, values) => saveMenuItemAction(menu, item.id, request, values)}
            onSaved={onClose}
          >
            <ConfirmButton
              action={() => deleteMenuItemAction(menu, item.id)}
              title={`Supprimer « ${item.label} » ?`}
              description="Le lien disparaît aussitôt du site."
              confirmLabel="Supprimer"
              variant="ghost"
              className="text-destructive"
            >
              Supprimer
            </ConfirmButton>
          </RecordForm>
        </div>
      )}
    </div>
  );
}
