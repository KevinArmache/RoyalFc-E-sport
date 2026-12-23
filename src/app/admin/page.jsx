import Link from "next/link";
import { ArrowRightIcon, InboxIcon, MailPlusIcon, SendIcon, ShieldCheckIcon } from "lucide-react";
import { addExamplesAction, deleteExamplesAction, publishAllAction } from "@/actions/content";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { PreviewButton } from "@/components/admin/preview-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EXAMPLE_SLUGS } from "@/cms/examples";
import { getTable, TABLES } from "@/cms/tables";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { countPending, hasExamples } from "@/lib/publish";

export const metadata = {
  // Complet : le modèle de titre de layout.jsx ne vaut que pour les pages des sous-dossiers.
  title: { absolute: "Vue d'ensemble | Dashboard Royal FC" },
  description: "Accueil du dashboard de Royal FC.",
};

export default async function OverviewPage() {
  const session = await requireAdmin();
  const { counts, pending, examples } = await withAdmin(session, async (tx) => {
    const [row] = await tx.$queryRaw`
      SELECT
        (SELECT count(*)::integer FROM "user" WHERE NOT banned) AS members,
        (SELECT count(*)::integer FROM invitation WHERE "acceptedAt" IS NULL AND "revokedAt" IS NULL AND "expiresAt" > now()) AS invitations,
        (SELECT count(*)::integer FROM contact_message WHERE status = 'NEW')
          + (SELECT count(*)::integer FROM application WHERE status = 'NEW') AS messages`;
    return {
      counts: row,
      pending: await countPending(tx),
      examples: await hasExamples(tx, EXAMPLE_SLUGS.map(getTable)),
    };
  });
  const waiting = TABLES.filter(({ key }) => pending[key]);
  const total = waiting.reduce((sum, { key }) => sum + pending[key], 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Bonjour ${session.user.name}`} title="Vue d'ensemble">
        Gérez ici le site du football et de l&apos;e-sport, sans toucher au code.
      </PageHeader>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <Tile href="#pending" label="À publier" value={total} icon={<SendIcon />} />
        <Tile href="/admin/inbox" label="Nouveaux messages" value={counts.messages} icon={<InboxIcon />} />
        <Tile href="/admin/members" label="Administrateurs actifs" value={counts.members} icon={<ShieldCheckIcon />} />
        <Tile href="/admin/members" label="Invitations en attente" value={counts.invitations} icon={<MailPlusIcon />} />
      </ul>

      <Card id="pending" spotlight={false} className="scroll-mt-24">
        <CardHeader>
          <CardTitle>Modifications en attente</CardTitle>
          <CardDescription>
            {total === 0
              ? "Tout est en ligne : le site affiche la dernière version de chaque contenu."
              : "Enregistrées ici, invisibles pour les visiteurs tant que vous ne les publiez pas."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {total > 0 && (
            <ul className="grid gap-2 md:grid-cols-2">
              {waiting.map(({ key, label, href }) => (
                <li key={key}>
                  <Link
                    href={href}
                    className="group flex min-h-14 items-center gap-3 rounded-md border border-border bg-background px-3.5 text-sm font-semibold transition-all duration-300 hover:border-primary/60 hover:shadow-glow active:scale-[0.98]"
                  >
                    <span className="min-w-0 flex-1">{label}</span>
                    <Badge>{pending[key]}</Badge>
                    <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            {total > 0 && (
              <ConfirmButton
                action={publishAllAction.bind(null, null)}
                title="Tout publier ?"
                description={`${total} modification${total > 1 ? "s" : ""} en attente, dans tous les écrans, seront visibles sur le site.`}
                confirmLabel="Tout publier"
                confirmVariant="default"
              >
                Tout publier
              </ConfirmButton>
            )}
            <PreviewButton path="/football">Aperçu football</PreviewButton>
            <PreviewButton path="/esport">Aperçu e-sport</PreviewButton>
          </div>
        </CardContent>
      </Card>

      <Card spotlight={false}>
        <CardHeader>
          <CardTitle>Contenus d&apos;exemple</CardTitle>
          <CardDescription>
            Des joueurs, des matchs et des articles fictifs, tous marqués « Exemple », pour voir le site rempli avant
            d&apos;y mettre les vrais.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {examples ? (
            <ConfirmButton
              action={deleteExamplesAction}
              title="Supprimer tous les exemples ?"
              description="Seuls les contenus marqués « Exemple » sont supprimés, du site comme du dashboard, avec leurs images. Les vôtres restent, ainsi que les textes et les images des chapitres."
              confirmLabel="Supprimer les exemples"
              variant="outline"
            >
              Supprimer les exemples
            </ConfirmButton>
          ) : (
            <ActionButton variant="outline" action={addExamplesAction}>
              Ajouter des exemples
            </ActionButton>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Tile({ href, label, value, icon }) {
  return (
    <li>
      <Link href={href} className="group block h-full">
        <Card className="h-full transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/50">
          <CardContent className="flex h-full flex-col gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 place-items-center rounded-md bg-surface-strong text-primary-text transition-transform duration-500 ease-spring group-hover:scale-110 group-hover:-rotate-6 [&_svg]:size-5"
            >
              {icon}
            </span>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-auto text-3xl font-extrabold tracking-tight sm:text-4xl">{value}</p>
          </CardContent>
        </Card>
      </Link>
    </li>
  );
}
