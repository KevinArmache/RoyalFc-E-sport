import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { findInvitation } from "@/lib/invitations";
import { InviteForm } from "./invite-form";

export const metadata = {
  title: "Invitation",
  description: "Créez votre accès administrateur au site de Royal FC.",
  // Le jeton de l'adresse n'est pas transmis aux sites ouverts depuis cette page.
  referrer: "no-referrer",
};

export default function InvitePage({ params }) {
  return (
    <Suspense fallback={<InviteFallback />}>
      <Invitation params={params} />
    </Suspense>
  );
}

async function Invitation({ params }) {
  const { token } = await params;
  const invitation = await findInvitation(token);

  if (!invitation) {
    return (
      <Card>
        <CardHeader>
          <CardTitle as="h1">Ce lien n&apos;est plus valable</CardTitle>
          <CardDescription>
            Il a expiré, a déjà servi ou a été annulé. Demandez un nouveau lien à la personne qui vous a invité.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button size="lg" className="w-full" asChild>
            <Link href="/login">Aller à la connexion</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Bienvenue dans l&apos;équipe</CardTitle>
        <CardDescription>
          Créez votre accès administrateur pour{" "}
          <span className="font-semibold break-all text-foreground">{invitation.email}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <InviteForm token={token} email={invitation.email} />
      </CardContent>
    </Card>
  );
}

function InviteFallback() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Votre invitation</CardTitle>
        <CardDescription>Vérification du lien...</CardDescription>
      </CardHeader>
      <CardContent>
        <FormSkeleton fields={3} />
      </CardContent>
    </Card>
  );
}
