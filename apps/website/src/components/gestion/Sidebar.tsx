'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { Icon, type IconName } from './Icon';

export type NavLink = { href: string; label: string; icon: IconName };

type Props = {
  links: NavLink[];
  username: string;
  role: string;
  logout: () => Promise<void>;
};

function isActive(pathname: string, href: string) {
  return href === '/gestion' ? pathname === href : pathname.startsWith(href);
}

/** Barre latérale fixe (ordinateur) ou tiroir (mobile), défilable si le contenu dépasse. */
export function Sidebar({ links, username, role, logout }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Ferme le tiroir avec Échap ; un clic sur un lien le ferme aussi (onClick).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      {/* Barre du haut (mobile) */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ivoire/[0.06] bg-noir/85 px-4 backdrop-blur-md lg:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          aria-controls="gestion-sidebar"
          className="-mr-2 grid size-11 place-items-center rounded-[10px] text-ivoire/70 transition-[color,scale] duration-150 hover:text-ivoire active:scale-[0.96]"
        >
          <Icon name="menu" />
        </button>
      </div>

      {/* Voile derrière le tiroir */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-noir/60 backdrop-blur-[2px] transition-opacity duration-200 ease-out lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        id="gestion-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-[#0c0c0c] shadow-[1px_0_0_rgba(231,224,210,0.06)] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-6">
          <Brand />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fermer le menu"
            className="-mr-2 grid size-10 place-items-center rounded-[10px] text-ivoire/60 transition-[color,scale] duration-150 hover:text-ivoire active:scale-[0.96] lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Zone défilante : la navigation ne pousse jamais le compte hors de l'écran */}
        <nav
          aria-label="Gestion"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4"
        >
          <p className="eyebrow px-3 pb-3 text-ivoire/35">Espace de gestion</p>
          <ul className="flex flex-col gap-1">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    onClick={() => setOpen(false)}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-[background-color,color] duration-150',
                      active
                        ? 'bg-ivoire/[0.06] text-ivoire'
                        : 'text-ivoire/55 hover:bg-ivoire/[0.03] hover:text-ivoire',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-y-3 left-0 w-0.5 rounded-full bg-or transition-opacity duration-150',
                        active ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <span
                      className={active ? 'text-or' : 'text-ivoire/40 group-hover:text-ivoire/70'}
                    >
                      <Icon name={link.icon} />
                    </span>
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="eyebrow px-3 pb-3 pt-8 text-ivoire/35">Site</p>
          <Link
            onClick={() => setOpen(false)}
            href="/"
            className="flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm text-ivoire/55 transition-[background-color,color] duration-150 hover:bg-ivoire/[0.03] hover:text-ivoire"
          >
            <span className="text-ivoire/40">
              <Icon name="external" />
            </span>
            Voir le site vitrine
          </Link>
        </nav>

        {/* Compte */}
        <div className="shrink-0 p-3 shadow-[0_-1px_0_rgba(231,224,210,0.06)]">
          <div className="flex items-center gap-3 rounded-[14px] p-2">
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-or/15 font-display text-base uppercase text-or"
            >
              {username.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-ivoire">{username}</p>
              <p className="truncate text-xs text-ivoire/45">{role}</p>
            </div>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1">
            <Link
              onClick={() => setOpen(false)}
              href="/gestion/mot-de-passe"
              className="flex h-10 items-center justify-center gap-2 rounded-[10px] text-xs text-ivoire/55 transition-[background-color,color] duration-150 hover:bg-ivoire/[0.04] hover:text-ivoire"
            >
              <Icon name="lock" className="size-4" />
              Mot de passe
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-[10px] text-xs text-ivoire/55 transition-[background-color,color,scale] duration-150 hover:bg-ivoire/[0.04] hover:text-ivoire active:scale-[0.96]"
              >
                <Icon name="logout" className="size-4" />
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}

function Brand() {
  return (
    <Link href="/gestion" className="font-display text-xl text-ivoire">
      Carter <span className="italic text-or">family</span>
    </Link>
  );
}
