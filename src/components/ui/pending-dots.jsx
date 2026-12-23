// Trois points qui battent : attente affichée dans un bouton.
export function PendingDots() {
  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-[pop_0.9s_ease-in-out_infinite_alternate] rounded-full bg-current"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
