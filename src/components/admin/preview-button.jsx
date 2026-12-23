import { EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

// Ouvre une page du site avec les brouillons, dans un nouvel onglet.
export function PreviewButton({ path = "/", children = "Aperçu", ...props }) {
  return (
    <form action="/api/preview" method="post" target="_blank">
      <input type="hidden" name="path" value={path} />
      <Button type="submit" variant="outline" {...props}>
        <EyeIcon aria-hidden="true" />
        {children}
      </Button>
    </form>
  );
}
