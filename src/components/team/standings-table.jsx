import { Crest } from "@/components/team/crest";
import { ExampleBadge } from "@/components/team/example-badge";
import { cn } from "@/lib/utils";

const COLUMNS = [
  ["played", "J", "Matchs joués"],
  ["won", "V", "Victoires", "max-md:hidden"],
  ["drawn", "N", "Nuls", "max-md:hidden"],
  ["lost", "D", "Défaites", "max-md:hidden"],
  ["goalsFor", "BP", "Buts marqués", "max-lg:hidden"],
  ["goalsAgainst", "BC", "Buts encaissés", "max-lg:hidden"],
];

// Classement d'une compétition. Sur téléphone, les colonnes essentielles seulement.
export function StandingsTable({ table: { competition, season, rows }, caption = "visible" }) {
  const isExample = rows.some((row) => row.isExample);

  return (
    <table className="w-full border-collapse text-left tabular-nums" data-nosnippet={isExample ? "" : undefined}>
      <caption className={cn("mb-4 text-left", caption === "hidden" && "sr-only")}>
        <span className="flex flex-wrap items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl">
          {competition}
          <span className="text-sm font-semibold tracking-normal text-muted-foreground">{season}</span>
          <ExampleBadge show={isExample} />
        </span>
      </caption>
      <thead>
        <tr className="border-b border-border text-xs font-bold text-muted-foreground">
          <th scope="col" className="w-10 py-3 pl-3">
            <abbr title="Rang" className="no-underline">#</abbr>
          </th>
          <th scope="col" className="py-3">Équipe</th>
          {COLUMNS.map(([key, short, label, className]) => (
            <th key={key} scope="col" className={cn("w-11 py-3 text-center", className)}>
              <abbr title={label} className="no-underline">{short}</abbr>
            </th>
          ))}
          <th scope="col" className="w-13 py-3 text-center">
            <abbr title="Différence de buts" className="no-underline">Diff</abbr>
          </th>
          <th scope="col" className="w-14 py-3 pr-3 text-right">
            <abbr title="Points" className="no-underline">Pts</abbr>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const difference = row.goalsFor - row.goalsAgainst;
          return (
            <tr
              key={row.id}
              className={cn("border-b border-border last:border-b-0", row.isClub && "bg-primary text-primary-foreground [&_*]:text-primary-foreground")}
            >
              <td className="rounded-l-md py-3 pl-3 text-lg font-extrabold">{row.rank}</td>
              <th scope="row" className={cn("py-3 pr-2", row.isClub ? "font-extrabold" : "font-semibold")}>
                <span className="flex items-center gap-2.5">
                  <Crest team={row.isClub && !row.logo ? "football" : undefined} logo={row.logo} name={row.teamName} sizes="28px" className="size-7" />
                  <span className="leading-tight">{row.teamName}</span>
                </span>
              </th>
              {COLUMNS.map(([key, , , className]) => (
                <td key={key} className={cn("py-3 text-center", className)}>{row[key]}</td>
              ))}
              <td className="py-3 text-center">{difference > 0 ? `+${difference}` : difference}</td>
              <td className="rounded-r-md py-3 pr-3 text-right text-lg font-extrabold">{row.points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
