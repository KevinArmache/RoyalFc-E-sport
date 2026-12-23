import Image from "next/image";
import { cn } from "@/lib/utils";
import { CLUB, PASSES, PITCH, RIVALS } from "@/three/football/poses";

// Images fixes tirées de la scène 3D (assets/3d/README.md). Le ballon tient sa place pendant que la
// scène se charge. Les autres racontent chaque chapitre quand l'appareil ne peut pas l'afficher, ou
// que les animations sont coupées. Cachées, elles ne sont pas téléchargées.

// Même cadrage que les poses hero et crowned : la 3D prend le relais sans saut.
export function BallStill({ crowned = false }) {
  return (
    <Image
      src={crowned ? "/stills/crowned.webp" : "/stills/ball.webp"}
      alt=""
      width={1200}
      height={1200}
      preload
      draggable={false}
      sizes="(min-aspect-ratio: 11/10) min(44rem, 45vw), 80vw"
      className="size-full transition-opacity duration-300 stage:opacity-0 motion-safe:no-stage:animate-float"
    />
  );
}

const Still = ({ name, width = 1200, height, className }) => (
  <Image
    src={`/stills/${name}.webp`}
    alt=""
    width={width}
    height={height}
    sizes="(min-aspect-ratio: 11/10) 50vw, 100vw"
    className={cn("max-h-full w-auto object-contain", className)}
  />
);

// Bords fondus, là où le décor continue hors du cadre.
const FADED = "mask-[radial-gradient(closest-side,#000_62%,transparent)]";

const STILLS = {
  origins: <Still name="burst" height={1063} className={FADED} />,
  training: (
    <>
      <Still name="lane-light" height={792} className={cn(FADED, "dark:hidden")} />
      <Still name="lane-dark" height={792} className={cn(FADED, "hidden dark:block")} />
    </>
  ),
  competition: <PitchDrawing className="h-full max-w-full [transform:perspective(70rem)_rotateX(34deg)_rotateZ(-13deg)]" />,
  honours: <Still name="crowned" height={1200} />,
  join: (
    <>
      <div className="absolute inset-x-[14%] bottom-[2%] h-[16%] rounded-[50%] bg-radial from-foreground/45 to-transparent to-70%" />
      <Still name="ball" height={1200} className="relative h-[92%]" />
    </>
  ),
};

// side : côté du texte sur un écran large, l'image prend l'autre. Sur téléphone, elle est au-dessus.
export function ChapterStill({ type, side }) {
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
        <div className="fx-still relative flex size-full items-center justify-center">{STILLS[type]}</div>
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
