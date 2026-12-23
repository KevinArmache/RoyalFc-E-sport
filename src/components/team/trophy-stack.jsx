import { TrophyCard } from "@/components/team/trophy-card";

// Trophées en cartes qui s'empilent : chacune reste en haut pendant que la suivante la recouvre.
// Le recul des cartes du dessous vient de data-stack (scroll-effects.js).
export function TrophyStack({ trophies, as }) {
  return (
    <ol data-stack="" className="flex flex-col gap-6 lg:gap-10">
      {trophies.map((trophy, index) => (
        <li
          key={trophy.id}
          className="motion-safe:sticky"
          // Chaque carte laisse voir le bord de la précédente. L'en-tête est rentré à ce moment-là.
          style={{ top: `calc(max(2rem, 50svh - 19rem) + ${index * 0.75}rem)` }}
        >
          <TrophyCard trophy={trophy} as={as} />
        </li>
      ))}
    </ol>
  );
}
