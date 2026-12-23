import { cn } from "@/lib/utils";

// Grandit avec le texte (field-sizing), sans barre de défilement.
function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content min-h-24 w-full min-w-0 rounded-md border border-input bg-background px-3.5 py-2.5 text-base",
        "placeholder:text-muted-foreground",
        "transition-[border-color,box-shadow] duration-300 hover:border-primary/50",
        "focus:border-primary focus:shadow-glow focus:outline-2 focus:outline-offset-1 focus:outline-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:focus:outline-destructive",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
