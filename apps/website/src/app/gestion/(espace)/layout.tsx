import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { logout } from '@/app/gestion/actions';
import { can } from '@/server/permissions';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = {
  title: { default: 'Gestion', template: '%s — Gestion' },
  robots: { index: false },
};

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  const links = [
    { href: '/gestion', label: 'Accueil', show: true },
    { href: '/gestion/membres', label: 'Membres', show: can(account, 'members.view') },
    { href: '/gestion/comptes', label: 'Comptes', show: can(account, 'accounts.manage') },
    {
      href: '/gestion/autorisations',
      label: 'Autorisations',
      show: can(account, 'permissions.manage'),
    },
  ].filter((l) => l.show);

  return (
    <div className="min-h-dvh bg-noir text-ivoire">
      <header className="border-b border-ivoire/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/" className="font-display text-lg">
              Carter <span className="italic text-or">family</span>
            </Link>
            <nav aria-label="Gestion" className="flex flex-wrap gap-5 text-sm text-ivoire/60">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-ivoire">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-ivoire/50">
              {account.username}
              <span className="text-or">
                {' '}
                · {account.isOwner ? 'Propriétaire' : (account.grade?.name ?? 'Sans grade')}
              </span>
            </span>
            <Link href="/gestion/mot-de-passe" className="text-ivoire/50 hover:text-ivoire">
              Mot de passe
            </Link>
            <form action={logout}>
              <button type="submit" className="text-ivoire/50 hover:text-ivoire">
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 md:px-8">{children}</main>
    </div>
  );
}
