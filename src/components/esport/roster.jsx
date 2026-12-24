import { SmartLink } from "@/components/site/smart-link";
import { SOCIAL_OPTIONS } from "@/cms/collections";
import { PlayerSelect } from "@/components/esport/player-select";
import { CmsImage } from "@/components/team/cms-image";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { Jersey } from "@/components/team/jersey";
import { Badge } from "@/components/ui/badge";

const OTHERS = { id: "others", name: "Joueurs" };

// Joueurs groupés par jeu, dans l'ordre des jeux puis des joueurs réglé dans le dashboard.
export function groupByGame(players, games) {
  const known = [...games, OTHERS];
  return known
    .map((game) => ({ game, players: players.filter((player) => (player.game?.id ?? OTHERS.id) === game.id) }))
    .filter((group) => group.players.length > 0);
}

// Écran de choix du joueur. groups : résultat de groupByGame. detailed : avec la présentation et les
// réseaux.
export function Roster({ label, groups, as, detailed = false }) {
  return (
    <PlayerSelect
      label={label}
      groups={groups.map(({ game, players }) => ({
        id: game.id,
        label: game.name,
        players: players.map((player) => ({ id: player.id, name: player.nickname || player.name, tile: <Tile player={player} /> })),
      }))}
      panels={Object.fromEntries(
        groups.flatMap(({ game, players }) =>
          players.map((player) => [player.id, <Panel key={player.id} player={player} game={game} as={as} detailed={detailed} />]),
        ),
      )}
    />
  );
}

function Portrait({ player, sizes, className, ...props }) {
  const { photo, nickname, name } = player;
  if (photo) return <CmsImage media={photo} alt="" sizes={sizes} className={className} {...props} />;
  return <Jersey team="esport" label={(nickname || name).slice(0, 2).toUpperCase()} className="absolute inset-0 m-auto size-4/5" />;
}

const Tile = ({ player }) => (
  <Portrait
    player={player}
    sizes="128px"
    className="absolute inset-0 size-full object-cover object-[50%_18%] grayscale transition duration-500 ease-expo group-hover/tile:scale-110 group-aria-selected/tile:scale-110 group-aria-selected/tile:grayscale-0"
  />
);

function Panel({ player, game, as: Heading = "h4", detailed }) {
  const { name, nickname, role, bio, stats, socials, isCaptain, isExample } = player;
  const title = nickname || name;
  // Le mot le plus long tient toujours dans la colonne.
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length), 5);

  return (
    <article {...exampleProps(player)} className="grid lg:grid-cols-[5fr_6fr] lg:items-end lg:gap-14">
      <div className="relative aspect-[5/6] max-h-[62svh] w-full animate-select-in overflow-hidden bg-surface-strong [clip-path:polygon(0_0,calc(100%-3rem)_0,100%_3rem,100%_100%,3rem_100%,0_calc(100%-3rem))] lg:max-h-[74svh]">
        <Portrait player={player} sizes="(min-width: 1024px) 45vw, 100vw" className="absolute inset-0 size-full object-cover object-[50%_22%]" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background to-transparent lg:hidden" />
        <span className="absolute top-4 left-4 flex flex-wrap gap-1.5 sm:top-5 sm:left-5">
          {isCaptain && <Badge>Capitaine</Badge>}
          <ExampleBadge show={isExample} className="border-transparent bg-background" />
        </span>
      </div>

      <div className="relative z-10 -mt-16 flex flex-col gap-5 [container-type:inline-size] sm:-mt-20 lg:mt-0 lg:gap-7 lg:pb-6">
        <div className="flex animate-rise-in flex-col gap-3">
          <p className="text-xs font-bold tracking-[0.2em] text-primary-text uppercase">{game.name}</p>
          <Heading
            className="text-5xl leading-[0.86] font-extrabold tracking-tighter break-words"
            style={{ fontSize: `clamp(2.75rem, ${Math.round(160 / longest)}cqi, 11rem)` }}
          >
            {title}
          </Heading>
          <p className="text-lg font-semibold sm:text-2xl">
            {[nickname && name, role].filter(Boolean).join(", ")}
          </p>
        </div>
        {stats.length > 0 && (
          <dl className="grid animate-rise-in grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-px overflow-hidden rounded-md border border-border bg-border [animation-delay:80ms]">
            {stats.map(({ label, value }, index) => (
              <div key={index} className="flex flex-col-reverse gap-1 bg-background p-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl leading-none font-extrabold tracking-tighter tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {detailed && bio && <p className="max-w-prose animate-rise-in text-pretty whitespace-pre-line text-muted-foreground [animation-delay:140ms]">{bio}</p>}
        {detailed && socials.length > 0 && (
          <ul aria-label={`Réseaux de ${title}`} className="flex flex-wrap gap-x-6">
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
    </article>
  );
}
