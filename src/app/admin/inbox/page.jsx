import { PageHeader } from "@/components/admin/page-header";
import { TabLinks } from "@/components/admin/tab-links";
import { TEAM_OPTIONS } from "@/cms/fields";
import { getTimeZone } from "@/lib/content";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { formatDateTime } from "@/lib/format";
import { InboxItem } from "./inbox-item";

export const metadata = { title: "Messages", description: "Les messages et les candidatures reçus par le site." };

const teamLabel = (team) => TEAM_OPTIONS.find(({ value }) => value === team)?.label;

export default async function InboxPage({ searchParams }) {
  const session = await requireAdmin();
  const applications = (await searchParams).view === "applications";
  const kind = applications ? "application" : "contactMessage";
  const { rows, counts } = await withAdmin(session, async (tx) => ({
    rows: await tx[kind].findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 200,
      include: { handledBy: { select: { name: true } } },
    }),
    counts: {
      messages: await tx.contactMessage.count({ where: { status: "NEW" } }),
      applications: await tx.application.count({ where: { status: "NEW" } }),
    },
  }));
  const timeZone = await getTimeZone();
  const withCount = (label, count) => (count ? `${label} (${count})` : label);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Messages">
        Ce que les visiteurs envoient depuis le site. Le nombre entre parenthèses compte les nouveaux.
      </PageHeader>
      <TabLinks
        label="Type de message"
        current={applications ? "/admin/inbox?view=applications" : "/admin/inbox"}
        items={[
          { href: "/admin/inbox", label: withCount("Contact", counts.messages) },
          { href: "/admin/inbox?view=applications", label: withCount("Candidatures", counts.applications) },
        ]}
      />
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">
          {applications ? "Aucune candidature pour l'instant. Elles arrivent par la page Rejoindre." : "Aucun message pour l'instant. Ils arrivent par la page Contact."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <InboxItem
              key={row.id}
              kind={kind}
              item={{
                id: row.id,
                name: row.name,
                email: row.email,
                phone: row.phone ?? null,
                title: applications ? (row.offerTitle ?? row.role ?? "Candidature spontanée") : row.subject,
                message: row.message,
                status: row.status,
                team: teamLabel(row.team) ?? null,
                date: formatDateTime(row.createdAt, timeZone),
                handledBy: row.handledBy?.name ?? null,
                // Avec une offre, le poste écrit par le candidat vient en plus.
                role: row.offerTitle ? row.role : null,
                guardian: row.isMinor ? `${row.guardianName}, ${row.guardianContact}` : null,
                links: row.links ?? [],
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
