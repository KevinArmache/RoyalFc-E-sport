import { cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold tracking-tight whitespace-nowrap",
    "transition-all duration-200 ease-out active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default:
          "fx-shine bg-primary text-primary-foreground hover:shadow-glow hover:brightness-105 active:brightness-95",
        secondary: "bg-secondary text-secondary-foreground hover:brightness-110 active:brightness-95",
        outline: "border border-border bg-transparent text-foreground hover:bg-surface active:bg-surface-strong",
        ghost: "bg-transparent text-foreground hover:bg-surface active:bg-surface-strong",
        destructive: "bg-destructive text-destructive-foreground hover:brightness-110 active:brightness-95",
        link: "text-foreground underline underline-offset-4 hover:text-primary-text",
      },
      size: {
        default: "h-11 px-5 text-sm sm:text-base",
        sm: "h-10 px-3.5 text-sm",
        lg: "h-13 px-7 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

// asChild : le style s'applique à l'enfant, par exemple un lien.
function Button({ className, variant, size, asChild = false, type, ...props }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
