// Squelette d'un écran du dashboard, pendant la vérification de la session et la lecture des données.
// Chaque écran a son fichier loading.jsx : celui du dossier parent ne couvre pas le passage d'un écran
// à l'autre.
export function ScreenSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Chargement en cours</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="fx-skeleton h-4 w-24 rounded-full" />
        <div className="fx-skeleton h-8 w-60 max-w-full rounded-full" />
        <div className="fx-skeleton h-5 w-96 max-w-full rounded-full" />
      </div>
      <div aria-hidden="true" className="fx-skeleton h-56 rounded-lg" />
      <div aria-hidden="true" className="fx-skeleton h-40 rounded-lg" />
    </div>
  );
}
