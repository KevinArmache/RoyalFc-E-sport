import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = {
  title: "Nouveau mot de passe",
  description: "Choisissez un nouveau mot de passe pour votre compte.",
  // Le jeton de l'adresse n'est pas transmis aux sites ouverts depuis cette page.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ params }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Choisissez un nouveau mot de passe</CardTitle>
        <CardDescription>
          Vos appareils connectés seront déconnectés. Vous pourrez ensuite vous reconnecter avec ce mot de passe.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<FormSkeleton />}>
          <ResetPasswordSection params={params} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

// Le lien est vérifié à l'envoi du formulaire : une adresse inventée n'apprend rien ici.
async function ResetPasswordSection({ params }) {
  const { token } = await params;
  return <ResetPasswordForm token={token} />;
}
