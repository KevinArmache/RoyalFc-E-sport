// En-têtes de sécurité de toutes les réponses. Pas de Content-Security-Policy complète pour
// l'instant : le script de thème de la mise en page racine est en ligne.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Le site ne s'affiche jamais dans un cadre (protection contre le clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentFeedback: true,
    // Réseau mobile coupé : pages demandées et formulaires envoyés attendent son retour au lieu
    // d'échouer (voir OfflineNotice).
    useOffline: true,
    // Styles écrits dans la page au lieu d'un fichier à part : sur un réseau lent, le premier affichage
    // n'attend plus une deuxième demande.
    inlineCss: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // Médiathèque du dashboard (Vercel Blob).
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
    // Largeurs proposées au navigateur. Les photos envoyées depuis le dashboard font 2400 px au plus.
    deviceSizes: [640, 828, 1080, 1440, 1920, 2400],
    imageSizes: [64, 128, 256, 384],
    // Une image ne change jamais sans changer d'adresse : gardée un mois une fois redimensionnée.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Logos et icônes : gardés un jour par le navigateur, puis revérifiés sans faire attendre.
      {
        source: "/:folder(logos|icons)/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
