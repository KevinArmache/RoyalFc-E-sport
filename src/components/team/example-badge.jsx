import { Badge } from "@/components/ui/badge";

// Signale un contenu d'exemple, à remplacer depuis le dashboard.
export function ExampleBadge({ show, className }) {
  return show ? <Badge variant="outline" className={className}>Exemple</Badge> : null;
}

// À poser sur le bloc : Google ne reprend jamais un contenu d'exemple dans ses résultats.
export const exampleProps = ({ isExample }) => (isExample ? { "data-nosnippet": "" } : {});
