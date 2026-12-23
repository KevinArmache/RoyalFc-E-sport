import Link from "next/link";
import { draftMode } from "next/headers";
import { EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPreviewSession } from "@/lib/content";

// Rappelle à un administrateur qu'il regarde les brouillons, que les visiteurs ne voient pas.
export async function PreviewBanner() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  const session = await getPreviewSession();

  return (
    <aside
      data-section="admin"
      data-theme="dark"
      aria-label="Aperçu"
      className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground shadow-card"
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <p className="flex min-w-0 items-center gap-2 font-semibold">
        <EyeIcon aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
        {session ? "Aperçu des brouillons" : "Aperçu fermé : votre session a pris fin"}
      </p>
      <div className="flex gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin">Dashboard</Link>
        </Button>
        <form action="/api/preview" method="post">
          <input type="hidden" name="off" value="1" />
          <input type="hidden" name="path" value="/" />
          <Button type="submit" size="sm">
            Quitter
          </Button>
        </form>
      </div>
    </aside>
  );
}
