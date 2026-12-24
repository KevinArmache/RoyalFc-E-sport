import { clsx } from "clsx";

// Ligne lumineuse entre les deux équipes : une bande en dégradé, inclinée comme les découpes de
// globals.css (data-side). Sa place vient de --at (three/seam.js), et elle s'éteint au bord de l'écran.
// Les unités cqw et cqh mesurent ce bloc, pas la fenêtre et sa barre de défilement. Safari d'avant 16 ne
// les connaît pas : --w et --h valent alors un centième de la fenêtre.
export function SeamLine({ className }) {
  return (
    <div
      aria-hidden="true"
      data-section="esport"
      data-theme="dark"
      className={clsx(
        "pointer-events-none overflow-clip [--h:1dvh] [--w:1vw] [container-type:size] supports-[width:1cqw]:[--h:1cqh] supports-[width:1cqw]:[--w:1cqw]",
        "[--glow:transparent,color-mix(in_srgb,var(--primary)_5%,transparent)_16%,color-mix(in_srgb,var(--primary)_17%,transparent)_32%,color-mix(in_srgb,var(--primary)_42%,transparent)_43%,color-mix(in_srgb,var(--primary)_85%,transparent)_48.5%,var(--primary)_49.5%,var(--primary)_50.5%,color-mix(in_srgb,var(--primary)_85%,transparent)_51.5%,color-mix(in_srgb,var(--primary)_42%,transparent)_57%,color-mix(in_srgb,var(--primary)_17%,transparent)_68%,color-mix(in_srgb,var(--primary)_5%,transparent)_84%,transparent]",
        "not-supports-[color:color-mix(in_srgb,red,blue)]:[--glow:rgb(255_201_60/0)_30%,var(--primary)_49.5%,var(--primary)_50.5%,rgb(255_201_60/0)_70%]",
        className,
      )}
    >
      <Band className="inset-x-0 top-1/2 [transform:translateY(calc(var(--at,0)*58*var(--h)_-_50%))_skewY(calc(atan2(16*var(--h),100*var(--w))*-1))] wide:hidden">
        <div className="h-28 bg-[linear-gradient(to_bottom,var(--glow))]" />
      </Band>
      <Band className="inset-y-0 left-1/2 hidden [transform:translateX(calc(var(--at,0)*56*var(--w)_-_50%))_skewX(calc(atan2(12*var(--w),100*var(--h))*-1))] wide:block">
        <div className="h-full w-36 bg-[linear-gradient(to_right,var(--glow))]" />
      </Band>
    </div>
  );
}

// Change à chaque image : le dégradé et les couleurs, plus longs à calculer, restent sur ses voisins.
const Band = ({ className, children }) => (
  <div data-seam="" className={clsx("absolute opacity-[calc((1-max(var(--at,0),var(--at,0)*-1))*14)] will-change-transform", className)}>
    {children}
  </div>
);
