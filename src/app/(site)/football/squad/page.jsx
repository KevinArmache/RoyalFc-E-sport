import { reveal } from "@/components/fx/reveal";
import { JsonLd } from "@/components/json-ld";
import { EmptyState } from "@/components/site/empty-state";
import { NextPages } from "@/components/team/next-pages";
import { PlayerProfile } from "@/components/team/player-profile";
import { StaffGrid } from "@/components/team/staff-grid";
import { PagePart, TeamPage } from "@/components/team/team-page";
import { cmsMetadata, rosterJsonLd } from "@/lib/seo";
import { getPlayers, getStaff } from "@/lib/team-content";

export const generateMetadata = () => cmsMetadata("football-squad");

const OTHERS = "Joueurs";

export default async function SquadPage() {
  const [players, staff] = await Promise.all([getPlayers("FOOTBALL"), getStaff("FOOTBALL")]);
  // Un groupe par poste, dans l'ordre choisi dans le dashboard.
  const groups = Map.groupBy(players, ({ role }) => role?.trim() || OTHERS);

  return (
    <TeamPage team="football" page="football-squad">
      <JsonLd data={rosterJsonLd("football", players, staff)} />
      {players.length === 0 && staff.length === 0 && (
        <EmptyState mark="football" title="L'effectif arrive">Les joueurs seront présentés ici dès leur publication.</EmptyState>
      )}
      {players.length > 0 && (
        // Une seule mosaïque : une tuile annonce chaque poste, ses joueurs la suivent.
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {[...groups].map(([role, members], index) => (
            <section key={role} aria-labelledby={`role-${index}`} className="contents">
              <RoleTile id={`role-${index}`} role={members.length > 1 && role !== OTHERS ? plural(role) : role} count={members.length} />
              <ul className="contents">
                {members.map((player) => (
                  <li key={player.id} {...reveal}>
                    <PlayerProfile player={player} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {staff.length > 0 && (
        <PagePart id="staff" title="Le staff" count={staff.length}>
          <StaffGrid staff={staff} as="h3" withBio />
        </PagePart>
      )}
      <NextPages pages={[{ href: "/football/fixtures", label: "Les matchs" }, { href: "/football/honours", label: "Le palmarès" }]} />
    </TeamPage>
  );
}

function RoleTile({ id, role, count }) {
  // Le mot le plus long tient toujours dans la tuile.
  const longest = Math.max(...role.split(/\s+/).map((word) => word.length), 6);
  return (
    <h2 id={id} {...reveal} className="[container-type:inline-size] flex aspect-[3/4.1] flex-col justify-between rounded-lg bg-primary p-4 leading-none font-extrabold text-primary-foreground sm:p-6">
      <span className="order-2 text-xl leading-none tracking-tighter first-letter:uppercase" style={{ fontSize: `clamp(1rem, ${Math.round(155 / longest)}cqi, 3.25rem)` }}>{role}</span>
      <span className="text-6xl tracking-tighter tabular-nums sm:text-8xl">
        <span className="sr-only">, </span>
        {count}
      </span>
    </h2>
  );
}

// « Attaquant » devient « Attaquants », « Gardien de but » devient « Gardiens de but ».
const plural = (role) => role.replace(/^\S+/, (word) => (/[sxz]$/i.test(word) ? word : `${word}s`));
