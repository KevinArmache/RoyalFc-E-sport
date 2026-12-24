// Section affichée (football, esport ou admin) et thème clair ou sombre, posés sur <html> en
// attributs data-section et data-theme. Les couleurs correspondantes sont dans globals.css.

// Choix du visiteur gardé séparément pour chaque section. « system » : réglage de l'appareil.
export const SECTIONS = {
  football: { storageKey: "rfc-theme-football", defaultTheme: "light" },
  esport: { storageKey: "rfc-theme-esport", defaultTheme: "dark" },
  admin: { storageKey: "rfc-theme-admin", defaultTheme: "system" },
};

// Premier segment des adresses aux couleurs du dashboard.
const ADMIN_PATHS = ["admin", "login", "forgot-password", "reset-password", "invite"];

export const appearanceConfig = { sections: SECTIONS, adminPaths: ADMIN_PATHS, lastSectionKey: "rfc-section" };

// Appliquée deux fois : en texte dans le <head>, avant le premier affichage (sinon la page
// clignote), puis importée par ThemeSync à chaque navigation. Elle ne doit donc rien utiliser
// d'autre que ses paramètres et le navigateur.
export function applyAppearance(pathname, { sections, adminPaths, lastSectionKey }) {
  const root = document.documentElement;
  // Le stockage peut être bloqué (navigation privée) : les valeurs par défaut s'appliquent.
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const first = pathname.split("/")[1];
  let section = "football";
  if (first === "") {
    // Page d'entrée : chaque équipe garde ses couleurs d'origine, et la page celles du football, en haut
    // de l'écran sur un téléphone.
    root.dataset.section = "football";
    root.dataset.theme = "light";
    return;
  }
  if (first === "football" || first === "esport") {
    section = first;
    try {
      localStorage.setItem(lastSectionKey, first);
    } catch {
      // Sans stockage, les pages communes gardent les couleurs du football.
    }
  } else if (adminPaths.includes(first)) {
    section = "admin";
  } else if (read(lastSectionKey) === "esport") {
    // Pages communes (contact, sponsors...) : couleurs de la dernière section visitée.
    section = "esport";
  }

  const { storageKey, defaultTheme } = sections[section];
  let theme = read(storageKey);
  if (theme !== "light" && theme !== "dark") theme = defaultTheme;
  if (theme === "system") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  root.dataset.section = section;
  root.dataset.theme = theme;
}

// Thème que le visiteur trouvera en entrant dans une section.
export function themeOf(section) {
  const { storageKey, defaultTheme } = SECTIONS[section];
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Stockage indisponible : le thème par défaut.
  }
  return defaultTheme;
}

export const appearanceScript = `(${applyAppearance.toString()})(location.pathname,${JSON.stringify(appearanceConfig)})`;

// Barre du navigateur mobile à la couleur du fond de la page.
export function syncBrowserBar() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
}

// Enregistre le choix du visiteur pour la section affichée.
export function saveTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  syncBrowserBar();
  try {
    localStorage.setItem(SECTIONS[root.dataset.section].storageKey, theme);
  } catch {
    // Stockage indisponible : le choix ne vaut que pour cette visite.
  }
}
