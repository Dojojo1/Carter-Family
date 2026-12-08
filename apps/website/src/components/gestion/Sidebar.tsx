'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { brandArt } from '@/config/assets';
import { cn } from '@/utils/cn';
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
          'fixed inset-y-0 left-0 z-50 flex w-[300px] flex-col bg-[#030303] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <SidebarFrame />

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer le menu"
          className="absolute right-6 top-6 z-10 grid size-10 place-items-center rounded-[10px] text-ivoire/60 transition-[color,scale] duration-150 hover:text-ivoire active:scale-[0.96] lg:hidden"
        >
          <Icon name="close" />
        </button>

        <Link
          href="/gestion"
          onClick={() => setOpen(false)}
          className="relative flex shrink-0 flex-col items-center px-8 pb-6 pt-8 text-center"
        >
          <Image
            src={brandArt.logo}
            alt="Carter Family, système de gestion"
            width={640}
            height={455}
            priority
            className="h-auto w-[212px] select-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
          />
        </Link>

        {/* Zone défilante : la navigation ne pousse jamais le bas de la barre hors de l'écran */}
        <nav
          aria-label="Gestion"
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain py-2 pl-[22px] pr-[26px]"
        >
          <ul className="flex flex-col gap-1">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative isolate flex h-[44px] items-center gap-4 pl-7 pr-3 font-display text-[1.1rem] font-medium transition-[color] duration-150',
                      active ? 'text-[#f4ead6]' : 'text-ivoire/80 hover:text-ivoire',
                    )}
                  >
                    {/* Entrée active : bordeaux en pointe de flèche, liseré or rosé */}
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-0 -z-10 transition-opacity duration-150 [clip-path:polygon(14px_0,100%_0,100%_100%,14px_100%,0_50%)]',
                        active
                          ? 'bg-[linear-gradient(90deg,#c58f67,#8a4a3e_60%,#5c2a26)] opacity-100'
                          : 'bg-ivoire/[0.06] opacity-0 group-hover:opacity-100',
                      )}
                    />
                    {active && (
                      <span
                        aria-hidden
                        className="absolute inset-px -z-10 bg-[linear-gradient(90deg,#7a1f2b_0%,#5a1620_55%,#3a1016_100%)] [clip-path:polygon(13.5px_0,100%_0,100%_100%,13.5px_100%,0_50%)]"
                      />
                    )}
                    <span
                      className={cn(
                        'transition-[color] duration-150',
                        active ? 'text-[#f0d9a8]' : 'text-[#c9a764] group-hover:text-[#e2c58a]',
                      )}
                    >
                      <Icon name={link.icon} className="size-[21px]" />
                    </span>
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative flex shrink-0 flex-col items-center gap-2 px-8 pb-12 pt-3">
          <Ornament className="w-36 opacity-80" />
          <Link
            href="/"
            className="flex h-10 items-center gap-2.5 rounded-[10px] px-3 font-display text-[0.95rem] text-ivoire/55 transition-[color] duration-150 hover:text-ivoire"
          >
            <Icon name="external" className="size-4" />
            Voir le site vitrine
          </Link>
        </div>
      </aside>

      {/* Colonne de contenu : la photo d'en-tête de chaque page s'y étend sur toute la largeur */}
      <div className="relative isolate min-h-dvh lg:pl-[300px]">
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
        <main className="gestion-enter mx-auto flex max-w-[1320px] flex-col gap-6 px-4 pb-12 sm:px-6 lg:px-10">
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

/** Fond velouté de la barre latérale et filet doré sur toute la hauteur, côté contenu. */
function SidebarFrame() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(140%_55%_at_50%_0%,#1c150e_0%,#0d0a07_48%,#070605_100%)]" />
      {/* Nature morte calée en bas, sur une hauteur fixe pour rester sous le menu même quand il
          s'allonge, fondue depuis le haut ; voile en pied pour garder le lien lisible */}
      <div className="absolute inset-x-0 bottom-0 h-[250px] overflow-hidden">
        <Image
          src={brandArt.sidebar}
          alt=""
          fill
          priority
          sizes="300px"
          className="object-cover object-bottom [mask-image:linear-gradient(180deg,transparent_0%,black_55%)]"
        />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-[linear-gradient(0deg,#070605_15%,rgba(7,6,5,0.75)_55%,rgba(7,6,5,0))]" />
      </div>
      <div className="grain-layer absolute inset-0 opacity-[0.05] mix-blend-overlay" />
      <div className="absolute inset-y-0 right-0 w-px bg-[#b8914f]/75" />
    </div>
  );
}
