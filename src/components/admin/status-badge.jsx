import { Badge } from "@/components/ui/badge";

// État d'un brouillon par rapport au site : { hasChanges, publishedAt, isExample }, et visible pour
// une section ou un lien, qui peuvent être publiés mais masqués.
export function StatusBadge({ row }) {
  return (
    <>
      {!row.publishedAt ? (
        <Badge variant="outline">Brouillon</Badge>
      ) : row.hasChanges ? (
        <Badge>À publier</Badge>
      ) : (
        row.visible !== false && <Badge variant="success">En ligne</Badge>
      )}
      {row.visible === false && <Badge variant="outline">Masqué</Badge>}
      {row.isExample && <Badge variant="secondary">Exemple</Badge>}
    </>
  );
}
