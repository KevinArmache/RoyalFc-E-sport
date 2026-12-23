import { siteUrl } from "@/lib/site-url";

export default function robots() {
  return {
    // Les pages de connexion restent lisibles : c'est leur balise noindex qui les écarte de Google.
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
