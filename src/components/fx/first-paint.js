// Au premier affichage, les classes fx-first et fx-wait (globals.css) dispensent le navigateur de mettre
// en page les blocs situés sous l'écran. Ils le sont ensuite un par un, de haut en bas, dans les temps
// morts : d'un seul coup, ce calcul bloquerait un petit téléphone plus d'une seconde.
const LATER = "[data-sheet] > *, [data-chapter] ~ section";

const idle = () =>
  new Promise((resolve) => {
    // Safari n'a pas requestIdleCallback.
    if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 200 });
    else setTimeout(resolve, 16);
  });

// Tout d'un coup : la page est courte, ou elle a été quittée avant la fin.
export function layOutAll() {
  document.documentElement.classList.remove("fx-first", "fx-wait");
}

export async function layOutRest(root) {
  if (!document.documentElement.classList.contains("fx-first")) return;

  const blocks = [...root.querySelectorAll(LATER)];
  for (const block of blocks) {
    await idle();
    Object.assign(block.style, { contentVisibility: "visible", animation: "none" });
    // Lire sa hauteur le met en page tout de suite, sans attendre les autres.
    block.getBoundingClientRect();
  }
  layOutAll();
  for (const block of blocks) Object.assign(block.style, { contentVisibility: "", animation: "" });
}
