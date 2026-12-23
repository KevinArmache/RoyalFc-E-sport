"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseIcon, CalendarDaysIcon, CircleUserRoundIcon, FileTextIcon, FilmIcon, Gamepad2Icon, HandshakeIcon,
  ImagesIcon, InboxIcon, LayoutDashboardIcon, ListOrderedIcon, MenuIcon, NewspaperIcon, PaletteIcon, PanelsTopLeftIcon,
  RadioIcon, SearchIcon, SettingsIcon, ShieldCheckIcon, SwordsIcon, TrophyIcon, UserRoundCogIcon, UsersRoundIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { COLLECTIONS } from "@/cms/collections";
import { cn } from "@/lib/utils";

const HOME = "/admin";

const COLLECTION_ICONS = {
  players: UsersRoundIcon, staff: UserRoundCogIcon, matches: CalendarDaysIcon, standings: ListOrderedIcon, trophies: TrophyIcon,
  games: Gamepad2Icon, tournaments: SwordsIcon, streams: RadioIcon, clips: FilmIcon, news: NewspaperIcon,
  gallery: ImagesIcon, recruitment: BriefcaseIcon, sponsors: HandshakeIcon,
};

const groups = [
  {
    items: [
      { href: HOME, label: "Vue d'ensemble", icon: LayoutDashboardIcon },
      { href: "/admin/inbox", label: "Messages", icon: InboxIcon },
    ],
  },
  {
    label: "Contenus",
    items: COLLECTIONS.map(({ slug, label }) => ({ href: `/admin/${slug}`, label, icon: COLLECTION_ICONS[slug] ?? FileTextIcon })),
  },
  {
    label: "Site",
    items: [
      { href: "/admin/pages", label: "Pages", icon: PanelsTopLeftIcon },
      { href: "/admin/menus", label: "Menus", icon: MenuIcon },
      { href: "/admin/appearance", label: "Apparence", icon: PaletteIcon },
      { href: "/admin/media", label: "Médiathèque", icon: ImagesIcon },
      { href: "/admin/seo", label: "Google et partage", icon: SearchIcon },
      { href: "/admin/settings", label: "Réglages", icon: SettingsIcon },
    ],
  },
  {
    label: "Accès",
    items: [
      { href: "/admin/members", label: "Administrateurs", icon: ShieldCheckIcon },
      { href: "/admin/account", label: "Mon compte", icon: CircleUserRoundIcon },
    ],
  },
];

// Toutes les adresses commencent par celle de l'accueil : pour lui, égalité stricte.
const isActive = (href, pathname) => pathname === href || (href !== HOME && pathname.startsWith(`${href}/`));

// Volet latéral sur téléphone et tablette, colonne collante sur grand écran.
export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const columnRef = useRef(null);

  // Amène l'écran actif au milieu de la colonne s'il est hors de vue, sans faire défiler la page.
  useEffect(() => {
    const column = columnRef.current;
    const active = column?.querySelector('[aria-current="page"]');
    if (!active) return;
    const link = active.getBoundingClientRect();
    const frame = column.getBoundingClientRect();
    if (link.top >= frame.top && link.bottom <= frame.bottom - 40) return;
    column.scrollTop += (link.top + link.bottom - frame.top - frame.bottom) / 2;
  }, [pathname]);

  const current = groups.flatMap((group) => group.items).find(({ href }) => isActive(href, pathname));
  const Icon = current?.icon ?? MenuIcon;

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className="flex min-h-12 items-center gap-3 rounded-md border border-border bg-surface px-3.5 font-semibold transition-colors hover:bg-surface-strong active:scale-[0.99] lg:hidden">
          <MenuIcon aria-hidden="true" className="size-5" />
          <span className="sr-only">Menu du dashboard, écran actuel : </span>
          <span className="flex min-w-0 items-center gap-2">
            <Icon aria-hidden="true" className="size-4 text-primary-text" />
            <span className="truncate">{current?.label ?? "Menu"}</span>
          </span>
        </DialogTrigger>
        <DialogContent side="left" title="Dashboard">
          <NavList pathname={pathname} onNavigate={() => setOpen(false)} />
        </DialogContent>
      </Dialog>

      <div className="hidden w-56 shrink-0 lg:block">
        {/* Le bas s'estompe tant que la liste continue. */}
        <div
          ref={columnRef}
          className="sticky top-24 -mx-2 max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain px-2 pb-10 [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,black_calc(100%-2.5rem),transparent)]"
        >
          <NavList pathname={pathname} />
        </div>
      </div>
    </>
  );
}

function NavList({ pathname, onNavigate }) {
  return (
    <nav aria-label="Navigation du dashboard" className="flex flex-col gap-5">
      {groups.map(({ label, items }) => (
        <div key={label ?? "main"}>
          {label && <p className="mb-1 px-3.5 text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">{label}</p>}
          <ul className="flex flex-col gap-0.5">
            {items.map(({ href, label: text, icon: Icon }) => {
              const active = isActive(href, pathname);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onNavigate={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex min-h-11 items-center gap-2.5 rounded-md px-3.5 text-sm font-semibold transition-all duration-300 active:scale-95 lg:min-h-10",
                      active
                        ? "bg-primary text-primary-foreground shadow-glow"
                        : "text-muted-foreground hover:bg-surface hover:text-foreground lg:hover:translate-x-1",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn("size-4 shrink-0 transition-transform duration-500 ease-spring group-hover:scale-110 group-hover:-rotate-12", active && "animate-pop")}
                    />
                    {text}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
