const AUTHOR = "Kevin Armache";
const AUTHOR_INSTAGRAM = "https://www.instagram.com/kevinarmache/";

// Signature de l'auteur : café qui fume, curseur qui clignote, nom en vague qui mène à
// Instagram. rel="author" rattache le développeur au site pour les moteurs de recherche.
export function Signature() {
  return (
    <p className="group/sig flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
      Fait avec
      <CoffeeIcon />
      <span className="sr-only">du café</span>
      et
      <span className="inline-flex items-center gap-1.5">
        du code
        <LaptopIcon />
      </span>
      par
      <a
        href={AUTHOR_INSTAGRAM}
        target="_blank"
        rel="author noopener noreferrer"
        data-magnetic=""
        aria-label={`${AUTHOR}, développeur du site, sur Instagram (nouvel onglet)`}
        className="group/name relative -mx-1 inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 font-extrabold tracking-tight text-primary-text"
      >
        <span aria-hidden="true" className="relative inline-flex">
          {Array.from(AUTHOR).map((char, index) => (
            <span
              key={`${char}-${index}`}
              className="inline-block animate-letter-wave"
              style={{ animationDelay: `${index * 55}ms` }}
            >
              {char === " " ? "\u00a0" : char}
            </span>
          ))}
          {/* Trait discret toujours visible (repère au toucher), trait plein au survol. */}
          <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary/30" />
          <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 rounded-full bg-primary transition-transform duration-500 ease-expo group-hover/name:scale-x-100 group-focus-visible/name:scale-x-100" />
        </span>
        <InstagramIcon />
      </a>
    </p>
  );
}

const line = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

function CoffeeIcon() {
  return (
    <svg
      {...line}
      strokeWidth="1.8"
      className="size-5 origin-bottom text-primary-text transition-transform duration-500 ease-spring group-hover/sig:-rotate-12"
    >
      {/* Vapeur : trois volutes qui montent en décalé. */}
      <path d="M7.5 3.5c-.5.7-.5 1.4 0 2.1" className="animate-steam [transform-box:fill-box]" />
      <path
        d="M10.5 3c-.5.8-.5 1.6 0 2.4"
        className="animate-steam [transform-box:fill-box] [animation-delay:0.5s]"
      />
      <path
        d="M13.5 3.5c-.5.7-.5 1.4 0 2.1"
        className="animate-steam [transform-box:fill-box] [animation-delay:1s]"
      />
      <path
        d="M3.5 8.5h14V14a5.5 5.5 0 0 1-5.5 5.5H9A5.5 5.5 0 0 1 3.5 14z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M17.5 10.5h1a2.5 2.5 0 0 1 0 5h-1.2" />
    </svg>
  );
}

function LaptopIcon() {
  return (
    <svg
      {...line}
      strokeWidth="1.8"
      className="size-5 text-primary-text transition-transform duration-500 ease-spring group-hover/sig:-translate-y-0.5"
    >
      <rect x="4.5" y="3.5" width="15" height="11" rx="1.5" fill="currentColor" fillOpacity="0.18" />
      {/* Code et curseur qui clignote sur l'écran. */}
      <path d="M8 7.25l1.5 1.5L8 10.25" strokeWidth="1.5" />
      <path d="M11.5 10.25h3" strokeWidth="1.5" className="animate-caret" />
      <path d="M2.5 19.5h19l-2-5h-15z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      {...line}
      strokeWidth="2"
      className="size-4 text-primary-text transition-transform duration-500 ease-spring group-hover/name:scale-110 group-hover/name:rotate-12"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}
