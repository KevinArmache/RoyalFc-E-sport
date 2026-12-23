import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { FxRuntime } from "@/components/fx/fx-runtime";
import { OfflineNotice } from "@/components/offline-notice";
import { ThemeSync } from "@/components/theme-sync";
import { publishedSettings } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
import { appearanceScript } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Le nom du site se change dans les réglages du dashboard.
export async function generateMetadata() {
  const { name } = await publishedSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: name, template: `%s | ${name}` },
    description: "Le site de Royal FC : l'équipe de football et l'équipe d'e-sport du club.",
    applicationName: name,
    authors: [{ name: "Kevin Armache", url: "https://www.instagram.com/kevinarmache/" }],
    creator: "Kevin Armache",
    publisher: name,
    // Pas d'adresse canonique ici : chaque page publique déclare la sienne. Héritée, elle ferait
    // passer toute page qui l'oublie pour une copie de l'accueil.
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    openGraph: { type: "website", locale: "fr_FR", siteName: name },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: "Royal FC", statusBarStyle: "black-translucent" },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Avant le premier affichage : couleurs de la section et thème choisi. La classe fx masque les
// éléments à faire apparaître au défilement ; si le JavaScript ne démarre pas dans les
// 4 secondes, elle est retirée pour que le contenu reste visible. La classe fx-first (voir
// globals.css) ne sert qu'à l'arrivée en haut d'une page : un lien vers un chapitre ou un
// rechargement a besoin tout de suite de la hauteur exacte.
const headScript = `try{${appearanceScript}}catch(e){}(function(r){r.classList.add("fx");if(!location.hash&&performance.getEntriesByType("navigation")[0]?.type==="navigate")r.classList.add("fx-first");setTimeout(function(){if(!window.__fxReady)r.classList.remove("fx")},4000)})(document.documentElement)`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="fr"
      data-section="football"
      data-theme="light"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#content"
          className="sr-only z-[100] rounded-md bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>
        {children}
        <div aria-hidden="true" className="fx-grain" />
        <OfflineNotice />
        <FxRuntime />
        <Suspense fallback={null}>
          <ThemeSync />
        </Suspense>
      </body>
    </html>
  );
}
