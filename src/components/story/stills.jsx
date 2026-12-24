import ball from "@/assets/stills/ball.webp";
import ballCrowned from "@/assets/stills/crowned.webp";
import burst from "@/assets/stills/burst.webp";
import duelDark from "@/assets/stills/duel-dark.webp";
import duelLight from "@/assets/stills/duel-light.webp";
import laneDark from "@/assets/stills/lane-dark.webp";
import laneLight from "@/assets/stills/lane-light.webp";
import pad from "@/assets/stills/pad.webp";
import padCrowned from "@/assets/stills/pad-crowned.webp";
import padParts from "@/assets/stills/pad-parts.webp";
import trackDark from "@/assets/stills/track-dark.webp";
import trackLight from "@/assets/stills/track-light.webp";
import { StaticImage } from "@/components/static-image";
import { cn } from "@/lib/utils";
import { CLUB, PASSES, PITCH, RIVALS } from "@/three/football/poses";

// Images fixes tirées de la scène 3D (assets/3d/README.md). Celle de l'ouverture tient la place du
// ballon ou de la manette pendant que la scène se charge. Les autres racontent chaque chapitre quand
// l'appareil ne peut pas l'afficher, ou que les animations sont coupées. Cachées, elles ne sont pas
// téléchargées.

const HEROES = {
  football: [ball, ballCrowned],
  esport: [pad, padCrowned],
};

// Même cadrage que les poses hero et crowned : la 3D prend le relais sans saut. preload : visible dès
// l'arrivée sur la page.
export function HeroStill({ team, crowned = false, preload = true, className }) {
  return (
    <StaticImage
      src={HEROES[team][crowned ? 1 : 0]}
      alt=""
      preload={preload}
      fetchPriority={preload ? "high" : undefined}
      draggable={false}
      sizes="(min-aspect-ratio: 11/10) min(44rem, 45vw), 80vw"
      className={cn("size-full transition-opacity duration-300 stage:opacity-0 motion-safe:no-stage:animate-float", className)}
    />
  );
}

const Still = ({ src, className }) => (
  <StaticImage
    src={src}
    alt=""
    sizes="(min-aspect-ratio: 11/10) 50vw, 100vw"
    className={cn("max-h-full w-auto object-contain", className)}
  />
);

// Bords fondus, là où le décor continue hors du cadre.
const FADED = "mask-[radial-gradient(closest-side,#000_62%,transparent)]";

// Une version par thème : le décor y prend les couleurs de la page.
const Themed = ({ light, dark, className }) => (
  <>
    <Still src={light} className={cn(className, "dark:hidden")} />
    <Still src={dark} className={cn(className, "hidden dark:block")} />
  </>
);

const Halo = () => <div className="absolute inset-[8%] rounded-full bg-radial from-primary/35 to-transparent to-65%" />;

const STILLS = {
  football: {
    origins: <Still src={burst} className={FADED} />,
    training: <Themed light={laneLight} dark={laneDark} className={FADED} />,
    competition: <PitchDrawing className="h-full max-w-full [transform:perspective(70rem)_rotateX(34deg)_rotateZ(-13deg)]" />,
    honours: <Still src={ballCrowned} />,
    join: (
      <>
        <div className="absolute inset-x-[14%] bottom-[2%] h-[16%] rounded-[50%] bg-radial from-foreground/45 to-transparent to-70%" />
        <Still src={ball} className="relative h-[92%]" />
      </>
    ),
  },
  esport: {
    origins: <Still src={padParts} />,
    training: <Themed light={trackLight} dark={trackDark} />,
    competition: <Themed light={duelLight} dark={duelDark} />,
    honours: (
      <>
        <Halo />
        <Still src={padCrowned} className="relative" />
      </>
    ),
    join: (
      <>
        <Halo />
        <Still src={pad} className="relative" />
      </>
    ),
  },
};

// side : côté du texte sur un écran large, l'image prend l'autre. Sur téléphone, elle est au-dessus.
export function ChapterStill({ team, type, side }) {
  return (
    <div
      aria-hidden="true"
      className="fx-still-track pointer-events-none absolute inset-0 hidden overflow-x-clip no-stage:block motion-reduce:no-stage:static motion-reduce:wide:no-stage:absolute"
    >
      <div
        className={cn(
          "sticky top-0 flex h-[58svh] items-center justify-center px-5 pt-[calc(var(--header-height)+1rem)] sm:px-8 wide:h-svh wide:w-[48%] wide:py-24",
          "motion-reduce:static motion-reduce:h-[46svh] motion-reduce:pt-12 motion-reduce:wide:h-full motion-reduce:wide:py-12",
          side === "left" ? "wide:ml-auto" : "wide:mr-auto",
        )}
      >
        <div className="fx-still relative flex size-full items-center justify-center">{STILLS[team][type]}</div>
      </div>
    </div>
  );
}

// Le terrain vu du dessus, avec les mêmes joueurs et les mêmes passes que la scène.
function PitchDrawing({ className }) {
  const { width, length, goalLine, centre } = PITCH;
  const half = width / 2;
  const far = goalLine + length;
  // Joueurs à mi-course.
  const spots = (team) => team.map(([x, z, toX, toZ]) => [(x + toX) / 2, (z + toZ) / 2]);

  return (
    <svg viewBox={`${-half - 6} ${goalLine - 6} ${width + 12} ${length + 12}`} fill="none" stroke="currentColor" strokeWidth="1.1" className={className}>
      <path d={`M${-half} ${goalLine}H${half}V${far}H${-half}ZM${-half} ${centre}H${half}`} />
      <circle cx="0" cy={centre} r="30" />
      {[[goalLine, 1], [far, -1]].map(([z, way]) => (
        <path
          key={z}
          d={`M-66 ${z}V${z + 54 * way}H66V${z}M-30 ${z}V${z + 18 * way}H30V${z}M-24 ${z + 54 * way}A30 30 0 0 ${way > 0 ? 0 : 1} 24 ${z + 54 * way}`}
        />
      ))}
      <path d={`M${PASSES.map(([x, z]) => `${x} ${z}`).join("L")}`} strokeWidth="2" strokeDasharray="6 4.5" />
      {spots(RIVALS).map(([x, z], index) => <circle key={index} cx={x} cy={z} r="4.8" fill="var(--background)" strokeWidth="1.6" />)}
      {spots(CLUB).map(([x, z], index) => <circle key={index} cx={x} cy={z} r="6" fill="currentColor" stroke="none" />)}
    </svg>
  );
}
