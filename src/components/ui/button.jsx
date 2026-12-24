import { Slot } from "radix-ui";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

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

export { Button };
