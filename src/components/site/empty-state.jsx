import { Mark } from "@/components/site/logo";

// Page dont le contenu n'est pas encore publié.
export function EmptyState({ mark = "crown", title, children }) {
  return (
    <div className="flex flex-col items-start gap-5 border-t border-border pt-10">
      <Mark name={mark} className="size-14 opacity-25" />
      <h2 className="text-2xl font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {children && <p className="max-w-xl text-pretty text-muted-foreground">{children}</p>}
    </div>
  );
}
