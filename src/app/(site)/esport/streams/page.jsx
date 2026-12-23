import { JsonLd } from "@/components/json-ld";
import { ClipWall } from "@/components/esport/clip-wall";
import { LiveStream, StreamList } from "@/components/esport/streams";
import { EmptyState } from "@/components/site/empty-state";
import { NextPages } from "@/components/team/next-pages";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { clipItem } from "@/lib/clips";
import { getTimeZone } from "@/lib/content";
import { clipsJsonLd, cmsMetadata } from "@/lib/seo";
import { getClips, getStreams } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("esport-streams");

export default async function StreamsPage() {
  const [{ live, upcoming, channels }, clips, timeZone] = await Promise.all([getStreams(), getClips(), getTimeZone()]);
  // En grand : le direct en cours, sinon le prochain.
  const [main, ...others] = [...live, ...upcoming];

  return (
    <TeamPage team="esport" page="esport-streams">
      <JsonLd data={clipsJsonLd(clips)} />
      {!main && channels.length === 0 && clips.length === 0 && (
        <EmptyState mark="esport" title="Le direct arrive">Les chaînes et les clips de l&apos;équipe seront affichés ici.</EmptyState>
      )}
      {main && <LiveStream stream={main} timeZone={timeZone} as="h2" />}
      {others.length > 0 && (
        <PagePart id="upcoming" title="Au programme">
          <StreamList streams={others} timeZone={timeZone} />
        </PagePart>
      )}
      {channels.length > 0 && (
        <PagePart id="channels" title="Les chaînes" count={channels.length}>
          <StreamList streams={channels} timeZone={timeZone} />
        </PagePart>
      )}
      {clips.length > 0 && (
        <PagePart id="clips" title="Les clips" count={clips.length}>
          <ClipWall clips={clips.map(clipItem)} />
        </PagePart>
      )}
      <NextPages pages={[{ href: "/esport/players", label: "Les joueurs" }, { href: "/esport/join", label: "Rejoindre l'équipe" }]} />
    </TeamPage>
  );
}
