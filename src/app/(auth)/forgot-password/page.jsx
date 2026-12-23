import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { canSendMail } from "@/lib/mail";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata = {
  title: "Mot de passe oublié",
  description: "Recevez un lien pour choisir un nouveau mot de passe.",
};

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Mot de passe oublié</CardTitle>
        <CardDescription>
          Indiquez l&apos;adresse de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {canSendMail ? (
          <ForgotPasswordForm />
        ) : (
          <Notice>
            L&apos;envoi d&apos;e-mails n&apos;est pas encore activé. En attendant, un autre administrateur peut
            retirer votre compte puis vous inviter de nouveau.
          </Notice>
        )}
        <Button variant="link" className="-my-2" asChild>
          <Link href="/login">Retour à la connexion</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
