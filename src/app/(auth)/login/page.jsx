import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { Notice } from "@/components/ui/notice";
import { getSession } from "@/lib/dal";
import { safeRedirectPath } from "@/lib/redirect";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Connexion",
  description: "Accès réservé aux administrateurs du site de Royal FC.",
};

export default function LoginPage({ searchParams }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h1">Connexion au dashboard</CardTitle>
        <CardDescription>
          Réservé aux administrateurs de Royal FC. L&apos;accès se fait sur invitation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<FormSkeleton />}>
          <LoginSection searchParams={searchParams} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function LoginSection({ searchParams }) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const next = safeRedirectPath(params.next);
  if (session) redirect(next);

  return (
    <div className="flex flex-col gap-5">
      {params.reset !== undefined && (
        <Notice tone="success">Mot de passe enregistré. Vous pouvez vous connecter.</Notice>
      )}
      <LoginForm next={next} />
    </div>
  );
}
