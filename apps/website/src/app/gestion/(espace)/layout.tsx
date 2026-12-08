import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { logout } from '@/app/gestion/actions';
import { GestionShell, type NavLink } from '@/components/gestion/Sidebar';
import { can } from '@/server/permissions';
import { closePreviousWeek } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';
import { readTolerance } from '@/server/settings';
import { openGaps } from '@/server/stock';

export const metadata: Metadata = {
  title: { default: 'Gestion', template: '%s — Gestion' },
  robots: { index: false },
};

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  // Clôture du dimanche faite au premier passage de la semaine (une seule fois).
  const prisma = requireDatabase();
  await closePreviousWeek(prisma).catch(() => undefined);
  // Nombre d'écarts à traiter, affiché à côté de l'onglet Justifications.
  let gaps = 0;
  if (can(account, 'justifications.manage')) {
    const [rows, tolerance] = await Promise.all([openGaps(prisma), readTolerance(prisma)]);
    gaps = rows.filter((g) => g.open > tolerance).length;
  }
  const links: NavLink[] = [{ href: '/gestion', label: 'Accueil', icon: 'home' }];
  if (account.memberId) links.push({ href: '/gestion/moi', label: 'Mon espace', icon: 'user' });
  if (can(account, 'members.view'))
    links.push({ href: '/gestion/membres', label: 'Membres', icon: 'users' });
  if (can(account, 'stock.view'))
    links.push({ href: '/gestion/stock', label: 'Stock', icon: 'box' });
  links.push({ href: '/gestion/activites', label: 'Activités', icon: 'bolt' });
  if (can(account, 'justifications.manage'))
    links.push({
      href: '/gestion/justifications',
      label: 'Justifications',
      icon: 'scale',
      count: gaps,
    });
  if (can(account, 'accounting.view'))
    links.push({ href: '/gestion/comptabilite', label: 'Comptabilité', icon: 'ledger' });
  links.push({ href: '/gestion/classement', label: 'Classement', icon: 'trophy' });
  links.push({ href: '/gestion/agenda', label: 'Agenda', icon: 'calendar' });
  if (can(account, 'accounts.manage') || can(account, 'permissions.manage'))
    links.push({ href: '/gestion/conseil', label: 'Conseil', icon: 'shield' });
  if (can(account, 'settings.manage'))
    links.push({ href: '/gestion/reglages', label: 'Réglages', icon: 'gear' });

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
