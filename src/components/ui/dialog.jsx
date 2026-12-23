"use client";

import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

const SIDES = {
  center:
    "top-1/2 left-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-lg border data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
  left: "inset-y-0 left-0 h-dvh w-[min(20rem,86vw)] border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
};

// side="left" : volet latéral (menu sur téléphone).
function DialogContent({ side = "center", title, className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        aria-describedby={undefined}
        className={cn(
          "fixed z-50 flex flex-col border-border bg-popover text-popover-foreground shadow-card duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in",
          SIDES[side],
          className,
        )}
        {...props}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border py-2 pr-2 pl-5">
          <DialogPrimitive.Title className="min-w-0 truncate font-bold tracking-tight">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="Fermer"
            className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-strong active:scale-90"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </DialogPrimitive.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Dialog, DialogClose, DialogContent, DialogTrigger };
