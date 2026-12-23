// Couleurs du site : valeurs de départ (les mêmes que dans globals.css), couleurs déduites et
// contrôle du contraste (WCAG AA : 4,5 pour 1 pour le texte).

export const COLOR_TOKENS = [
  { name: "background", label: "Fond" },
  { name: "surface", label: "Cartes" },
  { name: "border", label: "Bordures" },
  { name: "foreground", label: "Texte" },
  { name: "muted", label: "Texte discret" },
  { name: "primary", label: "Accent (boutons)" },
  { name: "onPrimary", label: "Texte sur l'accent" },
  { name: "accentText", label: "Texte accentué" },
];

export const PALETTES = [
  {
    id: "football-light", team: "FOOTBALL", mode: "LIGHT", label: "Football clair",
    colors: { background: "#ffffff", surface: "#f5f5f5", border: "#e0e0e0", foreground: "#0a0a0a", muted: "#5c5c5c", primary: "#0a0a0a", onPrimary: "#ffffff", accentText: "#0a0a0a" },
  },
  {
    id: "football-dark", team: "FOOTBALL", mode: "DARK", label: "Football sombre",
    colors: { background: "#0a0a0a", surface: "#161616", border: "#2b2b2b", foreground: "#fafafa", muted: "#a3a3a3", primary: "#ffffff", onPrimary: "#0a0a0a", accentText: "#ffffff" },
  },
  {
    id: "esport-dark", team: "ESPORT", mode: "DARK", label: "E-sport sombre",
    colors: { background: "#141210", surface: "#1f1c18", border: "#332e26", foreground: "#f7f5f0", muted: "#a39a8a", primary: "#ffc93c", onPrimary: "#17140f", accentText: "#ffc93c" },
  },
  {
    id: "esport-light", team: "ESPORT", mode: "LIGHT", label: "E-sport clair",
    colors: { background: "#fffdf8", surface: "#f5f1e8", border: "#e2dbcb", foreground: "#17140f", muted: "#6f675a", primary: "#ffc93c", onPrimary: "#17140f", accentText: "#8a5a06" },
  },
];

export const getPalette = (id) => PALETTES.find((palette) => palette.id === id) ?? null;

const HEX = /^#[0-9a-f]{6}$/i;
export const isColor = (value) => typeof value === "string" && HEX.test(value);

// Couleurs enregistrées, complétées par celles de départ. Une valeur invalide est ignorée : ces
// couleurs finissent dans une balise <style>.
export const completeColors = (id, colors) =>
  Object.fromEntries(
    COLOR_TOKENS.map(({ name }) => [
      name,
      isColor(colors?.[name]) ? colors[name].toLowerCase() : getPalette(id).colors[name],
    ]),
  );

const channels = (hex) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);

function luminance(hex) {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(first, second) {
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

export const MIN_CONTRAST = 4.5;

const PAIRS = [
  ["foreground", "background", "Texte sur le fond"],
  ["foreground", "surface", "Texte sur les cartes"],
  ["muted", "background", "Texte discret sur le fond"],
  ["muted", "surface", "Texte discret sur les cartes"],
  ["onPrimary", "primary", "Texte des boutons"],
  ["accentText", "background", "Texte accentué sur le fond"],
  ["accentText", "surface", "Texte accentué sur les cartes"],
];

export const checkContrast = (colors) =>
  PAIRS.map(([text, background, label]) => {
    const ratio = contrast(colors[text], colors[background]);
    return { label, text, ratio, ok: ratio >= MIN_CONTRAST };
  });

// Variables CSS d'une palette. Les teintes intermédiaires suivent les couleurs choisies.
export function paletteVariables(colors) {
  return {
    "--background": colors.background,
    "--surface": colors.surface,
    "--surface-strong": `color-mix(in srgb, ${colors.surface} 94%, ${colors.foreground})`,
    "--border": colors.border,
    "--foreground": colors.foreground,
    "--muted-foreground": colors.muted,
    "--primary": colors.primary,
    "--primary-foreground": colors.onPrimary,
    "--primary-text": colors.accentText,
  };
}

// Feuille de style des palettes modifiées. Celles de départ sont déjà dans globals.css.
export function palettesCss(rows) {
  return rows
    .flatMap(({ team, mode, colors }) => {
      const palette = PALETTES.find((item) => item.team === team && item.mode === mode);
      if (!palette) return [];
      const complete = completeColors(palette.id, colors);
      if (COLOR_TOKENS.every(({ name }) => complete[name] === palette.colors[name])) return [];
      const rules = Object.entries(paletteVariables(complete)).map(([name, value]) => `${name}:${value}`);
      return [`[data-section="${team.toLowerCase()}"][data-theme="${mode.toLowerCase()}"]{${rules.join(";")}}`];
    })
    .join("\n");
}
