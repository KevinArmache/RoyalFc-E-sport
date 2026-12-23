// Au premier affichage, la classe fx-first (globals.css) dispense le navigateur de mettre en page les
// blocs situés sous l'écran. Ils le sont ensuite un par un, de haut en bas, dans les temps morts :
// d'un seul coup, ce calcul bloquerait un petit téléphone plus d'une seconde.
const LATER = "[data-sheet], [data-chapter] ~ section";

const idle = () =>
  new Promise((resolve) => {
    // Safari n'a pas requestIdleCallback.
    if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 300 });
    else setTimeout(resolve, 16);
  });

export async function layOutRest(root) {
  const { classList } = document.documentElement;
  if (!classList.contains("fx-first")) return;

  const blocks = [...root.querySelectorAll(LATER)];
  for (const block of blocks) {
    await idle();
    block.style.contentVisibility = "visible";
    // Lire sa hauteur le met en page tout de suite, sans attendre les autres.
    block.getBoundingClientRect();
  }
  classList.remove("fx-first");
  for (const block of blocks) block.style.contentVisibility = "";
}
