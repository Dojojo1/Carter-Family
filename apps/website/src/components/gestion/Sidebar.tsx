'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { sidebarArt } from '@/config/assets';
import { Ornament } from './Ornament';
import { Icon, type IconName } from './Icon';

export type NavLink = { href: string; label: string; icon: IconName };

type Props = {
  links: NavLink[];
  username: string;
  role: string;
  logout: () => Promise<void>;
  children: ReactNode;
};

function isActive(pathname: string, href: string) {
  return href === '/gestion' ? pathname === href : pathname.startsWith(href);
}

/** Coque de la gestion : barre latérale (tiroir sur mobile), barre du haut avec le compte, contenu. */
export function GestionShell({ links, username, role, logout, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-dvh bg-noir text-ivoire antialiased">
      {/* Voile derrière le tiroir (mobile) */}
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
          'fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[#050505] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Marbre, cadre doré et blason : image découpée en 9 parties. Le blason et les coins gardent
            leurs proportions, seul le marbre s'étire avec la hauteur de l'écran. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            borderStyle: 'solid',
            borderWidth: 0,
            borderImage: `url(${sidebarArt}) 340 110 180 fill / 132px 43px 70px / 0 stretch`,
          }}
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer le menu"
          className="absolute right-3 top-3 grid size-10 place-items-center rounded-[10px] text-ivoire/60 transition-[color,scale] duration-150 hover:text-ivoire active:scale-[0.96] lg:hidden"
        >
          <Icon name="close" />
        </button>

        <Link
          href="/gestion"
          onClick={() => setOpen(false)}
          aria-label="Carter Family, tableau de bord"
          className="relative flex shrink-0 flex-col items-center px-6 pb-6 pt-[128px] text-center"
        >
          <span className="font-display text-[2.1rem] leading-none tracking-[0.03em] text-[#e6c98f] [font-variant-caps:small-caps] [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
            Carter Family
          </span>
          <span className="mt-2.5 text-[0.7rem] uppercase tracking-[0.32em] text-ivoire/55">
            Système de gestion
          </span>
          <Ornament className="mt-4 w-36 text-or/70" />
        </Link>

        {/* Zone défilante : la navigation ne pousse jamais le bas de la barre hors de l'écran */}
        <nav
          aria-label="Gestion"
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-4"
        >
          <ul className="flex flex-col gap-1.5">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex h-[3.25rem] items-center gap-4 rounded-[10px] px-4 font-display text-[1.2rem] transition-[background-color,color] duration-150',
                      active
                        ? 'bg-[linear-gradient(90deg,#5e1c25,#33121a_70%,#24100f)] text-ivoire shadow-[inset_0_0_0_1px_rgba(196,96,96,0.28),0_8px_20px_-10px_rgba(94,28,37,0.9)]'
                        : 'text-ivoire/75 hover:bg-ivoire/[0.04] hover:text-ivoire',
                    )}
                  >
                    <span
                      className={cn(
                        'transition-[color] duration-150',
                        active ? 'text-or' : 'text-or/70 group-hover:text-or',
                      )}
                    >
                      <Icon name={link.icon} className="size-[22px]" />
                    </span>
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative flex shrink-0 flex-col items-center px-6 pb-[60px] pt-2">
          <Link
            href="/"
            className="flex h-11 w-full items-center gap-3 rounded-[10px] px-4 text-sm text-ivoire/50 transition-[background-color,color] duration-150 hover:bg-ivoire/[0.04] hover:text-ivoire"
          >
            <Icon name="external" />
            Voir le site vitrine
          </Link>
        </div>
      </aside>

      {/* Colonne de contenu : la photo d'en-tête de chaque page s'y étend sur toute la largeur */}
      <div className="relative isolate min-h-dvh lg:pl-[280px]">
        <div className="relative z-20 flex h-16 items-center justify-between gap-4 px-4 sm:px-6 md:h-20 lg:justify-end lg:px-10">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            aria-controls="gestion-sidebar"
            className="-ml-2 grid size-11 place-items-center rounded-[10px] text-ivoire/75 transition-[color,scale] duration-150 hover:text-ivoire active:scale-[0.96] lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <AccountMenu username={username} role={role} logout={logout} />
        </div>
        <main className="gestion-enter mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-12 sm:px-6 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}

function AccountMenu({ username, role, logout }: Omit<Props, 'links' | 'children'>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Compte de ${username}`}
        className="flex items-center gap-3 rounded-full bg-noir/40 p-1 pr-3 shadow-[inset_0_0_0_1px_rgba(184,154,86,0.18)] backdrop-blur-md transition-[background-color,scale] duration-150 hover:bg-noir/60 active:scale-[0.96]"
      >
        <span className="grid size-10 place-items-center rounded-full bg-[linear-gradient(135deg,#b89a56,#6e5a30)] font-display text-base font-semibold uppercase text-noir shadow-[0_0_0_2px_#0b0a09,0_0_0_3px_rgba(184,154,86,0.6)]">
          {username.slice(0, 2)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-40 truncate font-display text-base text-ivoire">
            {username}
          </span>
          <span className="block text-xs text-or/75">{role}</span>
        </span>
        <Icon
          name="chevron"
          className={cn(
            'size-4 text-ivoire/60 transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>
      <div
        role="menu"
        className={cn(
          'absolute right-0 top-full mt-2 w-56 origin-top-right rounded-2xl bg-[#121212]/95 p-1.5 shadow-[0_0_0_1px_rgba(231,224,210,0.08),0_24px_48px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-[opacity,scale,translate] duration-150 ease-out',
          open ? 'opacity-100' : 'pointer-events-none -translate-y-1 scale-[0.98] opacity-0',
        )}
      >
        <div className="px-3 pb-2 pt-2.5">
          <p className="truncate text-sm text-ivoire">{username}</p>
          <p className="truncate text-xs text-or/80">{role}</p>
        </div>
        <Link
          role="menuitem"
          href="/gestion/mot-de-passe"
          tabIndex={open ? 0 : -1}
          className="flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm text-ivoire/70 transition-[background-color,color] duration-150 hover:bg-ivoire/[0.05] hover:text-ivoire"
        >
          <Icon name="lock" className="size-4" />
          Mot de passe
        </Link>
        <form action={logout}>
          <button
            role="menuitem"
            type="submit"
            tabIndex={open ? 0 : -1}
            className="flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-sm text-ivoire/70 transition-[background-color,color] duration-150 hover:bg-ivoire/[0.05] hover:text-ivoire"
          >
            <Icon name="logout" className="size-4" />
            Déconnexion
          </button>
        </form>
      </div>
    </div>
  );
}
