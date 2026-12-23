import { XIcon } from "lucide-react";
import { SmartLink } from "@/components/site/smart-link";
import { CmsImage } from "@/components/team/cms-image";
import { exampleProps } from "@/components/team/example-badge";
import { PlayerCard } from "@/components/team/player-card";
import { SOCIAL_OPTIONS } from "@/cms/collections";

// Joueur de la page Effectif. S'il a une fiche (parcours, chiffres, réseaux), elle s'ouvre au-dessus
// de la page avec l'attribut popover : aucun JavaScript, et le texte reste lisible par Google.
export function PlayerProfile({ player, sizes }) {
  const { id, name, nickname, number, role, photo, bio, stats, socials } = player;
  if (!nickname && !bio && stats.length === 0 && socials.length === 0) {
    return <PlayerCard player={player} as="h3" sizes={sizes} />;
  }

  const target = `player-${id}`;
  return (
    <div className="relative">
      <PlayerCard player={player} as="h3" sizes={sizes} />
      <button type="button" popoverTarget={target} aria-label={`Ouvrir la fiche de ${name}`} className="absolute inset-0 rounded-lg" />

      <div
        id={target}
        {...exampleProps(player)}
        popover="auto"
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] border-t border-border bg-background p-6 text-foreground opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-500 ease-expo backdrop:bg-black/50 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-500 translate-y-10 open:translate-y-0 open:opacity-100 open:backdrop:opacity-100 starting:open:translate-y-10 starting:open:opacity-0 starting:open:backdrop:opacity-0 sm:p-10 lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-[min(38rem,46vw)] lg:rounded-none lg:border-t-0 lg:border-l"
      >
        <div className="flex items-start justify-between gap-4">
          <p aria-hidden="true" className="text-[clamp(5rem,22vw,11rem)] leading-[0.8] font-extrabold tracking-tighter tabular-nums">
            {number ?? ""}
          </p>
          <button
            type="button"
            popoverTarget={target}
            popoverTargetAction="hide"
            aria-label="Fermer la fiche"
            className="grid size-12 shrink-0 place-items-center rounded-full border border-border transition-colors hover:bg-surface active:scale-90"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </button>
        </div>
        <p className="mt-8 text-3xl leading-none font-extrabold tracking-tighter text-balance sm:text-5xl">{name}</p>
        <p className="mt-3 text-muted-foreground">{[role, nickname && `«\u00a0${nickname}\u00a0»`].filter(Boolean).join(", ")}</p>
        {photo && (
          <CmsImage media={photo} alt="" sizes="(min-width: 1024px) 38rem, 100vw" className="mt-6 max-h-[45svh] w-full rounded-lg object-cover object-top" />
        )}
        {bio && <p className="mt-6 max-w-prose text-pretty whitespace-pre-line">{bio}</p>}
        {stats.length > 0 && (
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
            {stats.map(({ label, value }, index) => (
              <div key={index} className="flex flex-col-reverse gap-1 bg-background p-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl leading-none font-extrabold tracking-tighter tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {socials.length > 0 && (
          <ul aria-label={`Réseaux de ${name}`} className="mt-8 flex flex-wrap gap-x-6">
            {socials.map(({ platform, url }) => (
              <li key={url}>
                <SmartLink href={url} newTab className="inline-flex min-h-11 items-center font-semibold underline decoration-border decoration-2 underline-offset-8 hover:decoration-primary">
                  {SOCIAL_OPTIONS.find(({ value }) => value === platform)?.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
