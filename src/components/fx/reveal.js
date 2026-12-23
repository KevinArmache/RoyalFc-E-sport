// Apparition au défilement, à étaler sur un élément : <div {...reveal}>. FxRuntime marque l'élément
// dès qu'il est visible, parfois avant que React n'ait repris la page : l'écart est attendu.
export const reveal = { "data-reveal": "", suppressHydrationWarning: true };
export const revealScale = { "data-reveal": "scale", suppressHydrationWarning: true };
