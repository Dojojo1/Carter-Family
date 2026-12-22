'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { TraceSlot } from './CircuitTraces';
import { GestionAmbience } from './GestionAmbience';
import { Icon, type IconName } from './Icon';
import { OnlinePeople } from './OnlinePeople';

export type NavLink = { href: string; label: string; icon: IconName; count?: number };

type Props = {
  links: NavLink[];
  username: string;
  role: string;
  logout: () => Promise<void>;
  /** Fonds de la gestion (banque de photos, ADR 0020). */
  photos: string[];
  children: ReactNode;
};

export function isActive(pathname: string, href: string) {
  return href === '/gestion' ? pathname === href : pathname.startsWith(href);
}

/**
 * Coque de la gestion : barre latérale à gauche (logo, onglets, compte en bas). Grand écran :
 * dépliée. Écran plus étroit : repliée sur ses icônes, un bouton la déplie par-dessus la page ;
 * elle se replie en changeant d'onglet, avec Échap ou en touchant la page.
 */
export function GestionShell({ links, username, role, logout, photos, children }: Props) {
  const pathname = usePathname();
  // ouverte pour une page donnée : changer d'onglet la replie d'elle-même
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);
  // repliée sur écran étroit : les textes passent en lecture d'écran seulement
  const folded = !open && 'max-lg:sr-only';

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <div className="gestion-root grid min-h-dvh grid-cols-[4.5rem_minmax(0,1fr)] antialiased lg:grid-cols-[18.75rem_minmax(0,1fr)]">
      <GestionAmbience photos={photos} />
      {open && (
        <button
          type="button"
          aria-label="Replier le menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}
      <aside
        className={cn(
          'g-side sticky top-0 z-40 flex h-dvh flex-col bg-[rgba(16,15,17,0.52)] backdrop-blur-[1.375rem] backdrop-saturate-[1.4] transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:w-auto',
          open ? 'w-[18.75rem] bg-[rgba(16,15,17,0.88)]' : 'w-[4.5rem]',
        )}
      >
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Replier le menu' : 'Déplier le menu'}
          className="mx-auto mt-4 grid size-11 shrink-0 place-items-center rounded-[0.625rem] text-mute transition-[color,background-color] duration-200 hover:bg-white/[0.06] hover:text-ink lg:hidden"
        >
          <Icon name={open ? 'close' : 'menu'} className="size-5" />
        </button>
        <Link
          href="/gestion"
          aria-label="Carter Family, accueil de la gestion"
          className={cn('block px-6 pb-8 pt-7', !open && 'max-lg:hidden')}
        >
          <Image
            src="/images/gestion/logo.webp"
            alt=""
            width={640}
            height={455}
            priority
            className="mx-auto h-auto w-[11rem] drop-shadow-[0_0_1.125rem_rgba(216,180,106,0.25)]"
          />
        </Link>
        <nav
          aria-label="Gestion"
          className={cn(
            'min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:none]',
            open ? 'px-4' : 'px-3 max-lg:pt-3 lg:px-4',
          )}
        >
          <ul className="flex flex-col gap-0.5">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    title={link.label}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex h-11 items-center gap-3.5 rounded-[0.625rem] px-4 text-[0.95rem] transition-[color,background-color,box-shadow] duration-200',
                      !open && 'max-lg:justify-center max-lg:px-0',
                      active
                        ? 'bg-white/[0.07] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                        : 'text-[#b6b0a8] hover:bg-white/[0.04] hover:text-ink',
                    )}
                  >
                    <Icon
                      name={link.icon}
                      className={cn('size-[1.125rem] shrink-0', active && 'text-or')}
                    />
                    <span className={cn('truncate', folded)}>{link.label}</span>
                    {active && !link.count ? (
                      <span aria-hidden className={cn('g-led ml-auto', !open && 'max-lg:hidden')} />
                    ) : null}
                    {link.count ? (
                      <span
                        className={cn(
                          'ml-auto font-didone text-[1rem] text-danger',
                          !open &&
                            'max-lg:absolute max-lg:right-1.5 max-lg:top-1 max-lg:text-[0.75rem]',
                        )}
                      >
                        {link.count}
                        <span className="sr-only"> à traiter</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div
          className={cn(
            'mx-4 border-t border-white/10 px-1 py-4',
            !open && 'max-lg:mx-3 max-lg:px-0',
          )}
        >
          <OnlinePeople up folded={!open} />
          <AccountMenu username={username} role={role} logout={logout} up folded={!open} />
        </div>
        <TraceSlot />
      </aside>

      <main className="mx-auto flex min-h-dvh w-full min-w-0 max-w-[102.5rem] flex-col gap-5 px-4 pb-6 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        {children}
      </main>
    </div>
  );
}

export function AccountMenu({
  username,
  role,
  logout,
  up = false,
  folded = false,
}: Omit<Props, 'links' | 'children' | 'photos'> & {
  up?: boolean;
  /** Barre latérale repliée sur écran étroit : seulement l'initiale. */
  folded?: boolean;
}) {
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

  const item =
    'flex h-11 w-full items-center gap-3 px-4 text-[0.78rem] uppercase tracking-[0.12em] text-mute transition-[background-color,color] duration-150 hover:bg-raised hover:text-ink';

  return (
    <div ref={ref} className={cn('relative', up && 'w-full')}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Compte de ${username}`}
        className={cn(
          'flex items-center gap-3 py-2 text-[0.85rem] transition-[opacity] duration-150 hover:opacity-80',
          up && 'w-full',
          folded && 'max-lg:justify-center',
        )}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line font-didone text-base uppercase">
          {username.slice(0, 1)}
        </span>
        <span
          className={cn(
            'hidden min-w-0 text-left sm:block',
            up ? 'truncate' : 'whitespace-nowrap',
            folded && 'max-lg:hidden',
          )}
        >
          {username} <span className="text-mute">· {role}</span>
        </span>
        <Icon
          name="chevron"
          className={cn(
            'size-4 shrink-0 text-mute transition-transform duration-200',
            up && 'ml-auto',
            folded && 'max-lg:hidden',
            open !== up && 'rotate-180',
          )}
        />
      </button>
      <div
        role="menu"
        className={cn(
          'absolute z-40 w-60 border border-line bg-ground py-2 shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0.8)] transition-[opacity,translate] duration-150 ease-out',
          up ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2',
          open ? 'opacity-100' : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        <p className="px-4 pb-2 pt-1 text-xs text-mute sm:hidden">
          {username} · {role}
        </p>
        <Link
          role="menuitem"
          href="/gestion/mot-de-passe"
          tabIndex={open ? 0 : -1}
          className={item}
        >
          <Icon name="lock" className="size-4" />
          Mot de passe
        </Link>
        <Link role="menuitem" href="/" tabIndex={open ? 0 : -1} className={item}>
          <Icon name="external" className="size-4" />
          Site vitrine
        </Link>
        <form action={logout}>
          <button role="menuitem" type="submit" tabIndex={open ? 0 : -1} className={item}>
            <Icon name="logout" className="size-4" />
            Déconnexion
          </button>
        </form>
      </div>
    </div>
  );
}
