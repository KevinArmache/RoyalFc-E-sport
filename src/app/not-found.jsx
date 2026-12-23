import Link from "next/link";
import { PlainPage } from "@/components/site/plain-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TEAMS } from "@/lib/teams";

export const metadata = {
  title: "Page introuvable",
  description: "Cette page n'existe pas ou n'est plus en ligne.",
};

export default function NotFoundPage() {
  return (
    <PlainPage variant="subtle">
      <Card className="w-full max-w-lg animate-rise-in">
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center sm:p-10">
          <p className="text-6xl font-extrabold tracking-tighter text-primary-text">404</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Page introuvable</h1>
          <p className="max-w-md text-pretty text-muted-foreground">
            Le lien est peut-être ancien ou mal recopié. Reprenez depuis l&apos;une des deux équipes.
          </p>
          <div className="mt-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {Object.values(TEAMS).map((team) => (
              <Button key={team.id} variant="outline" asChild>
                <Link href={team.href}>{team.name}</Link>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </PlainPage>
  );
}
