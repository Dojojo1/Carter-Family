import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { logout } from '@/app/gestion/actions';
import { GestionShell, type NavLink } from '@/components/gestion/Sidebar';
import { can } from '@/server/permissions';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = {
  title: { default: 'Gestion', template: '%s — Gestion' },
  robots: { index: false },
};

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  const links: NavLink[] = [{ href: '/gestion', label: 'Tableau de bord', icon: 'home' }];
  if (can(account, 'members.view'))
    links.push({ href: '/gestion/membres', label: 'Membres', icon: 'users' });
  if (can(account, 'accounts.manage'))
    links.push({ href: '/gestion/comptes', label: 'Comptes', icon: 'key' });
  if (can(account, 'permissions.manage'))
    links.push({ href: '/gestion/autorisations', label: 'Grades et droits', icon: 'shield' });

  return (
    <GestionShell
      links={links}
      username={account.username}
      role={account.isOwner ? 'Propriétaire' : (account.grade?.name ?? 'Sans grade')}
      logout={logout}
    >
      {children}
    </GestionShell>
  );
}
