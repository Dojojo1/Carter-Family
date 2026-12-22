'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { GestionAmbience } from './GestionAmbience';
import { Icon } from './Icon';
import { OnlinePeople } from './OnlinePeople';
import { AccountMenu, isActive, type NavLink } from './Sidebar';

const TIME = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Europe/Paris',
});

/** Horloge centrale de la console et compte à rebours jusqu'à la clôture du dimanche minuit. */
function TopClock({ weekEnd }: { weekEnd: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const left = now ? Math.max(0, new Date(weekEnd).getTime() - now.getTime()) : 0;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  return (
    <div className="hidden text-center font-console md:block" aria-hidden>
      <b className="block h-8 text-[1.5rem] font-normal tracking-[0.06em] text-ink">
        {now ? TIME.format(now) : ''}
      </b>
      <span className="text-[0.7rem] tracking-[0.12em] text-mute">
        Clôture dimanche minuit{now ? ` · ${days} j ${String(hours).padStart(2, '0')} h` : ''}
      </span>
    </div>
  );
}

/**
 * Disposition « console » (ADR 0012) : barre du haut (logo, horloge, compte), contenu, et un dock d'icônes flottant en bas de l'écran pour naviguer.
 */
export function DockShell({
  links,
  username,
  role,
  logout,
  weekEnd,
  photos,
  children,
}: {
  links: NavLink[];
  username: string;
  role: string;
  logout: () => Promise<void>;
  weekEnd: string;
  /** Fonds de la gestion (banque de photos, ADR 0020). */
  photos: string[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div className="gestion-root g-dock min-h-dvh antialiased">
      <GestionAmbience photos={photos} />
      <div className="mx-auto flex min-h-dvh max-w-[102.5rem] flex-col gap-4 px-4 pb-24 pt-4 sm:px-6">
        <header className="grid grid-cols-[auto_1fr] items-center gap-4 px-1 md:grid-cols-[1fr_auto_1fr]">
          <Link href="/gestion" aria-label="Carter Family, accueil de la gestion">
            <Image
              src="/images/gestion/logo.webp"
              alt=""
              width={640}
              height={455}
              priority
              className="h-auto w-[5.75rem] drop-shadow-[0_0_1.125rem_rgba(216,180,106,0.28)] sm:w-[6.875rem]"
            />
          </Link>
          <TopClock weekEnd={weekEnd} />
          <div className="flex items-center justify-end gap-5">
            <OnlinePeople />
            <AccountMenu username={username} role={role} logout={logout} />
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-5">{children}</main>
      </div>

      <nav
        aria-label="Gestion"
        className="g-glass fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-end gap-1.5 overflow-x-auto rounded-[1.125rem] px-2.5 py-2 [scrollbar-width:none]"
      >
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? 'page' : undefined}
              aria-label={link.label}
              className={cn(
                'g-dock-item group relative grid size-12 flex-none place-items-center rounded-[0.75rem] transition-[width,height,background-color,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white/[0.07] hover:text-ink',
                active ? 'text-or' : 'text-mute',
              )}
            >
              <Icon name={link.icon} className="size-5" />
              <span className="pointer-events-none absolute bottom-[calc(100%+0.625rem)] hidden -translate-y-1 whitespace-nowrap rounded-md bg-[#0c0c0d] px-2.5 py-1 font-console text-[0.7rem] text-ink opacity-0 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 md:block">
                {link.label}
              </span>
              {link.count ? (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 font-console text-[0.62rem] font-semibold text-white">
                  {link.count}
                  <span className="sr-only"> à traiter</span>
                </span>
              ) : null}
              {active && (
                <span
                  aria-hidden
                  className="absolute bottom-1 size-1 rounded-full bg-or shadow-[0_0_0.5rem_var(--color-or)]"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
