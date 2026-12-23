import { removeMemberAction, setSuspendedAction } from "@/actions/members";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin, withAdmin } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { INVITATION_DAYS } from "@/lib/invitations";
import { canSendMail } from "@/lib/mail";
import { Invitations } from "./invitations";

export const metadata = {
  title: "Administrateurs",
  description: "Invitez, suspendez ou retirez les administrateurs du site de Royal FC.",
};

export default async function MembersPage() {
  const session = await requireAdmin();
  const { members, invitations } = await withAdmin(session, async (tx) => ({
    members: await tx.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, banned: true, createdAt: true },
    }),
    // Les invitations expirées restent affichées : un nouveau lien les relance.
    invitations: await tx.invitation.findMany({
      where: { acceptedAt: null, revokedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, createdAt: true, expiresAt: true, invitedBy: { select: { name: true } } },
    }),
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Administrateurs">
        Chaque administrateur a tous les droits : contenus, réglages du site et gestion des accès.
      </PageHeader>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Accès au dashboard</CardTitle>
            <CardDescription>
              Suspendre bloque un accès sans rien effacer. Retirer supprime le compte. Les contenus restent sur le
              site dans les deux cas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {members.map((member) => (
                <Member key={member.id} member={member} isSelf={member.id === session.user.id} />
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inviter un administrateur</CardTitle>
            <CardDescription>
              La personne reçoit un lien valable {INVITATION_DAYS} jours pour créer son accès.
              {!canSendMail && " Les e-mails ne sont pas encore activés : vous lui transmettrez le lien vous-même."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Invitations
              invitations={invitations.map(({ id, email, createdAt, expiresAt, invitedBy }) => {
                const expired = expiresAt <= new Date();
                return {
                  id,
                  email,
                  expired,
                  detail: [
                    `Créée le ${formatDate(createdAt)}${invitedBy ? ` par ${invitedBy.name}` : ""}`,
                    `${expired ? "expirée depuis le" : "valable jusqu'au"} ${formatDate(expiresAt)}`,
                  ].join(", "),
                };
              })}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Member({ member, isSelf }) {
  const { id, name, email, banned, createdAt } = member;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="min-w-0 break-words">{name}</span>
          {isSelf && <Badge variant="secondary">Vous</Badge>}
          {banned && <Badge variant="destructive">Suspendu</Badge>}
        </p>
        <p className="text-sm break-words text-muted-foreground">{email}</p>
        <p className="text-xs text-muted-foreground">Depuis le {formatDate(createdAt)}</p>
      </div>

      {!isSelf && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {banned ? (
            <ActionButton action={setSuspendedAction.bind(null, id, false)} variant="outline" size="sm">
              Réactiver
            </ActionButton>
          ) : (
            <ConfirmButton
              action={setSuspendedAction.bind(null, id, true)}
              title={`Suspendre ${name} ?`}
              description="Cette personne sera déconnectée de tous ses appareils et ne pourra plus se connecter. Vous pourrez réactiver son accès à tout moment."
              confirmLabel="Suspendre"
              variant="outline"
              size="sm"
            >
              Suspendre
            </ConfirmButton>
          )}
          <ConfirmButton
            action={removeMemberAction.bind(null, id)}
            title={`Retirer ${name} ?`}
            description="Son compte sera supprimé définitivement. Pour revenir, cette personne aura besoin d'une nouvelle invitation."
            confirmLabel="Retirer"
            variant="ghost"
            size="sm"
            className="text-destructive"
          >
            Retirer
          </ConfirmButton>
        </div>
      )}
    </li>
  );
}
