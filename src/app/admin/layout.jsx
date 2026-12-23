import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, LogOutIcon } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { AmbientBackground } from "@/components/fx/ambient-background";
import { ClubBrand } from "@/components/site/club-brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Toaster } from "@/components/ui/sonner";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/dal";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata = {
  title: { default: "Dashboard", template: "%s | Dashboard Royal FC" },
  robots: PRIVATE_ROBOTS,
};

// Cadre du dashboard, affiché aussitôt. Il ne protège rien : chaque page appelle requireAdmin.
export default function AdminLayout({ children }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-background">
      <AmbientBackground variant="subtle" className="fixed" />

      <header
        className="fx-header-scroll sticky top-0 z-40 border-b border-transparent"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8 lg:px-10">
          <Link href="/admin" className="flex min-h-11 items-center gap-2.5">
            <ClubBrand />
            <Badge>Admin</Badge>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="group rounded-full px-3 sm:px-4" asChild>
              <Link href="/" aria-label="Voir le site">
                <span className="hidden sm:inline">Voir le site</span>
                <ArrowUpRightIcon
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:gap-10 lg:px-10">
        <Suspense fallback={<div aria-hidden="true" className="h-12 lg:h-auto lg:w-56 lg:shrink-0" />}>
          <AdminNav />
        </Suspense>
        <main id="content" className="flex min-w-0 flex-1 flex-col gap-6">
          <Suspense fallback={null}>
            <PasswordReminder />
          </Suspense>
          {children}
        </main>
      </div>

      <footer
        className="mx-auto flex min-h-11 w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 text-sm text-muted-foreground sm:px-8 lg:px-10"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}
      >
        <p className="min-w-0 break-words">
          <Suspense fallback="Connecté">
            <SignedInAs />
          </Suspense>
        </p>
        <form action={logoutAction}>
          <SubmitButton variant="ghost" className="-mr-3 px-3" pendingLabel="Déconnexion...">
            <LogOutIcon aria-hidden="true" />
            Se déconnecter
          </SubmitButton>
        </form>
      </footer>

      <Toaster />
    </div>
  );
}

async function SignedInAs() {
  const session = await getSession();
  return session ? `Connecté avec ${session.user.email}` : null;
}

// Compte de départ : son mot de passe a été choisi par quelqu'un d'autre, il doit changer.
async function PasswordReminder() {
  const session = await getSession();
  if (!session?.user.mustChangePassword) return null;

  return (
    <Notice>
      Vous utilisez encore le mot de passe de départ.{" "}
      <Link href="/admin/account#password" className="font-bold underline underline-offset-4">
        Choisissez le vôtre
      </Link>
    </Notice>
  );
}
