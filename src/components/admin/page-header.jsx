// Titre d'un écran du dashboard. children : phrase d'introduction.
export function PageHeader({ eyebrow = "Dashboard", title, children }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{title}</h1>
      {children && <p className="mt-2 text-sm text-pretty text-muted-foreground sm:text-base">{children}</p>}
    </div>
  );
}
