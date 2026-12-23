import { Fragment } from "react";

// Découpe un texte en mots qui montent depuis un masque, en cascade.
// Le texte reste lisible tel quel par les moteurs de recherche et les lecteurs d'écran.
// `className` s'applique à un span interne pour ne pas écraser l'animation d'entrée.
export function SplitWords({ text, delay = 0, step = 60, className }) {
  const words = text.split(" ");

  return words.map((word, index) => (
    <Fragment key={`${word}-${index}`}>
      {/* Le masque déborde un peu du mot : accents en haut, jambages en bas, et dernière lettre que
          l'approche serrée ferait sortir à droite. */}
      <span className="-mt-[0.2em] -mr-[0.08em] -mb-[0.14em] inline-block overflow-hidden pt-[0.2em] pr-[0.08em] pb-[0.14em] align-bottom">
        <span
          className="inline-block origin-bottom-left animate-word-in"
          style={{ animationDelay: `${delay + index * step}ms` }}
        >
          {className ? <span className={className}>{word}</span> : word}
        </span>
      </span>
      {index < words.length - 1 && " "}
    </Fragment>
  ));
}
