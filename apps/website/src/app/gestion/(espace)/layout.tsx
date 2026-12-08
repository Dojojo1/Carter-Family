import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { logout } from '@/app/gestion/actions';
import { Sidebar, type NavLink } from '@/components/gestion/Sidebar';
import { can } from '@/server/permissions';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = {
  title: { default: 'Gestion', template: '%s — Gestion' },
  robots: { index: false },
};

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  const links: NavLink[] = [{ href: '/gestion', label: 'Accueil', icon: 'home' }];
  if (can(account, 'members.view'))
    links.push({ href: '/gestion/membres', label: 'Membres', icon: 'users' });
  if (can(account, 'accounts.manage'))
    links.push({ href: '/gestion/comptes', label: 'Comptes', icon: 'key' });
  if (can(account, 'permissions.manage'))
    links.push({ href: '/gestion/autorisations', label: 'Autorisations', icon: 'shield' });

  return (
    <div className="min-h-dvh bg-noir text-ivoire antialiased">
      <Sidebar
        links={links}
        username={account.username}
        role={account.isOwner ? 'Propriétaire' : (account.grade?.name ?? 'Sans grade')}
        logout={logout}
      />
      <div className="lg:pl-[272px]">
        <main className="gestion-enter mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 md:py-12 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
