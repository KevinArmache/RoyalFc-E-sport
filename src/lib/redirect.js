// Destination après connexion (?next=), partagée par le proxy et les Server Actions.

const BASE = "http://royalfc.invalid";

// Seuls les chemins internes sont acceptés. Plutôt que de lister les formes dangereuses
// ("//site.com", "/\site.com", "/<tabulation>/site.com" que le navigateur ramène à
// "//site.com"), l'adresse est résolue comme le ferait le navigateur et doit rester sur le site.
export function safeRedirectPath(value, fallback = "/admin") {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;

  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
