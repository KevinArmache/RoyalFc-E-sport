// Données structurées pour les moteurs de recherche. « < » est échappé : un texte saisi dans le
// dashboard ne peut pas fermer la balise et injecter du code.
export function JsonLd({ data }) {
  if (!data) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
