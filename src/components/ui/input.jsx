import { cn } from "@/lib/utils";

function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-background px-3.5 text-base",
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

export { Input };
