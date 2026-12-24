import { ArrowUpRightIcon } from "lucide-react";
import { reveal } from "@/components/fx/reveal";
import { StreamStage } from "@/components/esport/stream-stage";
import { ExampleBadge, exampleProps } from "@/components/team/example-badge";
import { LiveDot } from "@/components/team/live-dot";
import { Badge } from "@/components/ui/badge";
import { formatDay, formatTime } from "@/lib/format";
import { gridColumns, gridSpan } from "@/lib/grid";
import { cn } from "@/lib/utils";

const PLATFORMS = { TWITCH: "Twitch", YOUTUBE: "YouTube", KICK: "Kick", TIKTOK: "TikTok", FACEBOOK: "Facebook" };

const creditOf = ({ player, game }) => [player && (player.nickname || player.name), game?.name].filter(Boolean).join(", ");

// Un direct en grand, prêt à être lancé dans la page.
export function LiveStream({ stream, timeZone, as: Heading = "h3" }) {
  const { title, url, game, player, isLive, startsAt, isExample } = stream;
  const credit = creditOf(stream);

  return (
    <article {...exampleProps(stream)}>
      <StreamStage url={url} title={title} picture={game?.cover ?? player?.photo ?? null}>
        <div className="flex flex-col items-start gap-3">
          <div className="flex flex-wrap gap-2">
            {isLive ? (
              <Badge>
                <LiveDot />
                En direct
              </Badge>
            ) : (
              startsAt && (
                <Badge>
                  <time dateTime={startsAt.toISOString()}>{formatDay(startsAt, timeZone)}, {formatTime(startsAt, timeZone)}</time>
                </Badge>
              )
            )}
            <ExampleBadge show={isExample} className="bg-background/60" />
          </div>
          <Heading className="text-[clamp(2rem,6.5vw,5.5rem)] leading-[0.94] font-extrabold tracking-tighter text-balance">{title}</Heading>
          {credit && <p className="text-lg font-semibold sm:text-xl">{credit}</p>}
        </div>
      </StreamStage>
    </article>
  );
}

// Les autres diffusions : directs annoncés et chaînes à suivre.
export function StreamList({ streams, timeZone, as: Heading = "h3" }) {
  return (
    <ul className={cn("grid gap-3 sm:gap-4", gridColumns(streams.length))}>
      {streams.map((stream, index) => {
        const { id, title, url, platform, startsAt, isLive, isExample } = stream;
        const credit = creditOf(stream);
        const planned = startsAt && !isLive;
        return (
          <li key={id} {...exampleProps(stream)} {...reveal} className={gridSpan(index, streams.length)}>
            <article data-spotlight="" suppressHydrationWarning className="group flex h-full min-h-52 flex-col justify-between gap-8 overflow-hidden rounded-lg border border-border bg-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="flex flex-wrap gap-2">
                  {isLive && <Badge>En direct</Badge>}
                  {PLATFORMS[platform] && <Badge variant="secondary">{PLATFORMS[platform]}</Badge>}
                  <ExampleBadge show={isExample} />
                </span>
                <ArrowUpRightIcon aria-hidden="true" strokeWidth={1.5} className="size-8 shrink-0 transition-transform duration-500 ease-expo group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Heading className="text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">
                  <a href={url} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-primary">
                    {title}
                  </a>
                </Heading>
                {credit && <p className="text-muted-foreground">{credit}</p>}
                {planned && (
                  <p className="font-semibold first-letter:uppercase">
                    <time dateTime={startsAt.toISOString()}>{formatDay(startsAt, timeZone)}, {formatTime(startsAt, timeZone)}</time>
                  </p>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
