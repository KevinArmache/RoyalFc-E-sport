import { signOutOthersAction } from "@/actions/account";
import { ActionButton } from "@/components/admin/action-button";
import { PageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { countOtherSessions } from "@/lib/auth";
import { requireAdmin } from "@/lib/dal";
import { NameForm, PasswordForm } from "./account-forms";

export const metadata = {
  title: "Mon compte",
  description: "Votre nom, votre mot de passe et vos appareils connectés.",
};

export default async function AccountPage() {
  const session = await requireAdmin();
  const others = await countOtherSessions(session);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Mon compte">
        Vous vous connectez avec <span className="font-semibold break-all text-foreground">{session.user.email}</span>.
      </PageHeader>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <Card id="password" className="scroll-mt-24">
          <CardHeader>
            <CardTitle>Mot de passe</CardTitle>
            <CardDescription>Le changer déconnecte tous vos autres appareils.</CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordForm email={session.user.email} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Nom</CardTitle>
              <CardDescription>Affiché aux autres administrateurs, jamais sur le site.</CardDescription>
            </CardHeader>
            <CardContent>
              <NameForm name={session.user.name} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Autres appareils</CardTitle>
              <CardDescription>
                {others === 0
                  ? "Votre compte n'est ouvert que sur cet appareil."
                  : `Votre compte est aussi ouvert sur ${others} autre${others > 1 ? "s" : ""} appareil${others > 1 ? "s" : ""}.`}
              </CardDescription>
            </CardHeader>
            {others > 0 && (
              <CardContent>
                <ActionButton action={signOutOthersAction} variant="outline">
                  Déconnecter les autres appareils
                </ActionButton>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
