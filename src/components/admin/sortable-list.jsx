"use client";

import { useId, useOptimistic, useTransition } from "react";
import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";
import { notify } from "@/components/admin/notify";
import { cn } from "@/lib/utils";

const announce = {
  onDragStart: () => "Élément saisi. Flèches pour déplacer, Espace pour poser, Échap pour annuler.",
  onDragOver: ({ over }) => (over ? `Position ${over.data.current?.sortable.index + 1}.` : ""),
  onDragEnd: ({ over }) => (over ? `Élément posé en position ${over.data.current?.sortable.index + 1}.` : "Élément reposé."),
  onDragCancel: () => "Déplacement annulé.",
};

// Liste à réordonner en glissant la poignée, au doigt, à la souris ou au clavier. onReorder
// reçoit les identifiants dans le nouvel ordre et renvoie le résultat de la Server Action.
export function SortableList({ items, onReorder, renderItem, disabled }) {
  const id = useId();
  const [, startTransition] = useTransition();
  const [order, setOrder] = useOptimistic(items);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function end({ active, over }) {
    if (!over || active.id === over.id) return;
    const position = (key) => order.findIndex((item) => item.id === key);
    const next = arrayMove(order, position(active.id), position(over.id));
    startTransition(async () => {
      setOrder(next);
      notify(await onReorder(next.map((item) => item.id)));
    });
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
      accessibility={{
        announcements: announce,
        screenReaderInstructions: { draggable: "Espace pour saisir, flèches pour déplacer, Espace pour poser." },
      }}
    >
      <SortableContext items={order} strategy={verticalListSortingStrategy} disabled={disabled}>
        <ul className="flex flex-col gap-2">
          {order.map((item) => (
            <SortableItem key={item.id} id={item.id} disabled={disabled}>
              {renderItem(item)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({ id, disabled, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("flex items-stretch rounded-md border border-border bg-background", isDragging && "relative z-10 border-primary shadow-glow")}
    >
      {!disabled && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label="Déplacer"
          className="grid w-10 shrink-0 cursor-grab touch-none place-items-center rounded-l-md text-muted-foreground hover:bg-surface-strong hover:text-foreground active:cursor-grabbing"
        >
          <GripVerticalIcon aria-hidden="true" className="size-4" />
        </button>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
