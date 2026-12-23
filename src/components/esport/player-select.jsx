"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Écran de choix du joueur, comme dans un jeu : le joueur choisi en grand, les vignettes dessous. À la
// souris, passer sur une vignette suffit ; au clavier, les flèches.
//   groups   [{ id, label, players: [{ id, name, tile }] }], tile : contenu de la vignette
//   panels   { [id du joueur]: contenu affiché en grand }
export function PlayerSelect({ label, groups, panels }) {
  const id = useId();
  const listRef = useRef(null);
  const players = groups.flatMap((group) => group.players);
  const [chosen, setChosen] = useState(players[0].id);

  function choose(player, { focus = false } = {}) {
    setChosen(player.id);
    const tab = listRef.current.querySelector(`[data-player="${CSS.escape(player.id)}"]`);
    if (focus) tab.focus({ preventScroll: true });
    // La vignette choisie reste en vue, sans faire bouger la page.
    const { offsetLeft, offsetWidth } = tab;
    listRef.current.scrollTo({ left: offsetLeft - (listRef.current.clientWidth - offsetWidth) / 2, behavior: "smooth" });
  }

  function onKeyDown(event) {
    const index = players.findIndex((player) => player.id === chosen);
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: players.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    choose(players[(target + players.length) % players.length], { focus: true });
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      {players.map((player) => (
        <div
          key={player.id}
          id={`${id}-panel-${player.id}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${player.id}`}
          // Masqués, les autres restent dans la page : Google les lit.
          hidden={player.id !== chosen}
        >
          {panels[player.id]}
        </div>
      ))}

      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="relative -mx-5 flex gap-7 overflow-x-auto overscroll-x-contain px-5 pt-3 pb-4 [scrollbar-width:none] sm:-mx-8 sm:gap-10 sm:px-8 lg:mx-0 lg:px-0"
      >
        {groups.map((group) => (
          <div key={group.id} role="presentation" className="flex shrink-0 flex-col gap-3">
            {groups.length > 1 && (
              <p aria-hidden="true" className="border-l-2 border-primary pl-2.5 text-xs leading-none font-bold tracking-[0.16em] whitespace-nowrap text-muted-foreground uppercase">
                {group.label}
              </p>
            )}
            <div role="presentation" className="flex gap-2 sm:gap-3">
              {group.players.map((player) => {
                const active = player.id === chosen;
                return (
                  <button
                    key={player.id}
                    id={`${id}-tab-${player.id}`}
                    type="button"
                    role="tab"
                    data-player={player.id}
                    aria-selected={active}
                    aria-controls={`${id}-panel-${player.id}`}
                    aria-label={groups.length > 1 ? `${player.name}, ${group.label}` : player.name}
                    tabIndex={active ? 0 : -1}
                    onClick={() => choose(player)}
                    onPointerEnter={({ pointerType }) => {
                      if (pointerType === "mouse") setChosen(player.id);
                    }}
                    className={cn(
                      "group/tile relative size-20 shrink-0 bg-border p-0.5 transition duration-300 ease-expo [clip-path:polygon(0_0,calc(100%-1rem)_0,100%_1rem,100%_100%,1rem_100%,0_calc(100%-1rem))] focus-visible:bg-foreground sm:size-28 lg:size-32",
                      active ? "-translate-y-2 bg-primary" : "hover:bg-muted-foreground",
                    )}
                  >
                    <span className="relative block size-full overflow-hidden bg-surface-strong [clip-path:inherit]">{player.tile}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
