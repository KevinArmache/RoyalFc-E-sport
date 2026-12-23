import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Case à cocher native, dessinée aux couleurs du site.
function Checkbox({ className, ...props }) {
  return (
    <span className={cn("relative grid size-6 shrink-0 place-items-center", className)}>
      <input
        type="checkbox"
        data-slot="checkbox"
        className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[0.4rem] border-2 border-muted-foreground bg-background transition-colors duration-200 checked:border-primary checked:bg-primary aria-invalid:border-destructive"
        {...props}
      />
      <CheckIcon
        aria-hidden="true"
        strokeWidth={3.5}
        className="pointer-events-none size-4 scale-50 text-primary-foreground opacity-0 transition duration-200 ease-spring peer-checked:scale-100 peer-checked:opacity-100"
      />
    </span>
  );
}

// Case et son texte, sur toute la largeur touchable. id : unique dans la page.
function CheckboxField({ id, error, children, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm leading-6">
        <Checkbox id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
        <span className="min-w-0">{children}</span>
      </label>
      {error && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}

export { Checkbox, CheckboxField };
