'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { GestionAmbience } from './GestionAmbience';
import { Icon, type IconName } from './Icon';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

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

/** Couronne au trait, reprise du blason de la famille. */
export function Crown({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 30 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M2 19 L4 6 L10 11.5 L15 2 L20 11.5 L26 6 L28 19 Z" />
      <path d="M3 19 H27" />
    </svg>
  );
}

/** Nom de la famille : couronne, « CARTER » espacé, « family » en italique. */
export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className="flex items-center gap-3 whitespace-nowrap text-or">
      <Crown className={size === 'lg' ? 'h-6 w-8' : 'h-5 w-7'} />
      <span
        className={cn(
          'g-metal font-didone tracking-[0.42em]',
          size === 'lg' ? 'text-[1.9rem]' : 'text-[1.35rem]',
        )}
      >
        CARTER
      </span>
      <span
        className={cn(
          'g-gold -ml-1.5 font-didone italic',
          size === 'lg' ? 'text-xl' : 'text-[1.05rem]',
        )}
      >
        family
      </span>
    </span>
  );
}

/**
 * Coque de la gestion. Ordinateur : barre latérale fixe (nom, onglets, compte en bas).
 * Téléphone : barre du haut avec le nom et le compte, puis la rangée d'onglets défilante.
 */
export function GestionShell({ links, username, role, logout, photos, children }: Props) {
  const pathname = usePathname();
  const strip = useRef<HTMLUListElement>(null);

  // Sur téléphone, l'onglet actif est ramené dans la zone visible de la rangée.
  useEffect(() => {
    strip.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <div className="gestion-root min-h-dvh antialiased lg:grid lg:grid-cols-[18.75rem_minmax(0,1fr)]">
      <GestionAmbience photos={photos} />
      <aside className="g-side sticky top-0 hidden h-dvh flex-col bg-[rgba(16,15,17,0.52)] backdrop-blur-[1.375rem] backdrop-saturate-[1.4] lg:flex">
        <Link
          href="/gestion"
          aria-label="Carter Family, accueil de la gestion"
          className="block px-6 pb-8 pt-7"
        >
          <Image
            src={`${BASE}/images/gestion/logo.webp`}
            alt=""
            width={640}
            height={455}
            priority
            className="mx-auto h-auto w-[11rem] drop-shadow-[0_0_1.125rem_rgba(216,180,106,0.25)]"
          />
        </Link>
        <nav
          aria-label="Gestion"
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:none]"
        >
          <ul className="flex flex-col gap-0.5">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-11 items-center gap-3.5 rounded-[0.625rem] px-4 text-[0.95rem] transition-[color,background-color,box-shadow] duration-200',
                      active
                        ? 'bg-white/[0.07] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                        : 'text-[#b6b0a8] hover:bg-white/[0.04] hover:text-ink',
                    )}
                  >
                    <Icon
                      name={link.icon}
                      className={cn('size-[1.125rem] shrink-0', active && 'text-or')}
                    />
                    <span className="truncate">{link.label}</span>
                    {active && !link.count ? <span aria-hidden className="g-led ml-auto" /> : null}
                    {link.count ? (
                      <span className="ml-auto font-didone text-[1rem] text-danger">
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
        <div className="mx-4 border-t border-white/10 px-1 py-4">
          <AccountMenu username={username} role={role} logout={logout} up />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="g-glass relative border-b border-line lg:hidden">
          <div className="flex h-[4.5rem] items-center justify-between gap-4 px-5 sm:px-8">
            <Link href="/gestion" aria-label="Carter Family, accueil de la gestion">
              <Wordmark />
            </Link>
            <AccountMenu username={username} role={role} logout={logout} />
          </div>
          <nav aria-label="Gestion" className="px-5 sm:px-8">
            <ul
              ref={strip}
              className="-mb-px flex gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <li key={link.href} className="shrink-0">
                    <Link
                      href={link.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex h-12 items-center gap-1.5 border-b text-[0.74rem] uppercase tracking-[0.16em] transition-[color,border-color] duration-200',
                        active
                          ? 'border-or text-or'
                          : 'border-transparent text-mute hover:text-ink',
                      )}
                    >
                      {link.label}
                      {link.count ? (
                        <span className="-mt-2 text-[0.68rem] font-semibold text-danger">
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
        </header>
        <main className="mx-auto flex max-w-[102.5rem] flex-col gap-5 px-4 pb-6 pt-4 sm:px-6 lg:min-h-dvh lg:px-8 lg:pt-5">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AccountMenu({
  username,
  role,
  logout,
  up = false,
}: Omit<Props, 'links' | 'children' | 'photos'> & { up?: boolean }) {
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
        )}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line font-didone text-base uppercase">
          {username.slice(0, 1)}
        </span>
        <span
          className={cn('hidden min-w-0 text-left sm:block', up ? 'truncate' : 'whitespace-nowrap')}
        >
          {username} <span className="text-mute">· {role}</span>
        </span>
        <Icon
          name="chevron"
          className={cn(
            'size-4 shrink-0 text-mute transition-transform duration-200',
            up && 'ml-auto',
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
