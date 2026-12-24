import { clsx } from "clsx";
import { CROWN_MARK, ESPORT_MARK, FOOTBALL_MARK } from "@/components/site/marks";

const Shape = ({ path, className = "size-8" }) => (
  <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={clsx("shrink-0", className)}>
    <path fillRule="evenodd" d={path} />
  </svg>
);

const MARKS = { football: FOOTBALL_MARK, esport: ESPORT_MARK, crown: CROWN_MARK };

// Marque réduite, à la couleur du texte. name : football, esport ou crown (le club entier). className :
// avec sa taille, 32 px sinon.
export const Mark = ({ name, className }) => <Shape path={MARKS[name]} className={className} />;

// Celle du club, seule : la page d'erreur, chargée partout, n'a pas besoin des deux autres.
export const CrownMark = ({ className }) => <Shape path={CROWN_MARK} className={className} />;
