// Attente d'un formulaire : même hauteur que ses champs, pour que rien ne saute à l'arrivée.
export function FormSkeleton({ fields = 2 }) {
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">Chargement en cours</span>
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} aria-hidden="true" className="flex flex-col gap-2">
          <div className="fx-skeleton h-5 w-32 rounded-full" />
          <div className="fx-skeleton h-11 rounded-md" />
        </div>
      ))}
      <div aria-hidden="true" className="fx-skeleton h-13 rounded-md" />
    </div>
  );
}
