import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { logout } from '@/app/gestion/auth-actions';
import { DockShell } from '@/components/gestion/DockShell';
import { GestionBoot } from '@/components/gestion/GestionBoot';
import { OnlinePeople } from '@/components/gestion/OnlinePeople';
import { LiveRefresh } from '@/components/gestion/LiveRefresh';
import { PasteImages } from '@/components/gestion/PasteImages';
import { HoverPrefetch } from '@/components/gestion/HoverPrefetch';
import { PhotoZoom } from '@/components/gestion/PhotoZoom';
import { GestionShell, type NavLink } from '@/components/gestion/Sidebar';
import { can } from '@/server/permissions';
import { backdropPhotos } from '@/server/photo-bank';
import { closePreviousWeek } from '@/server/quotas';
import { BOOT_COOKIE, requireAccount, requireDatabase } from '@/server/session';
import { weekRange } from '@/server/week';

/** Disposition choisie (ADR 0012) : la barre latérale par défaut, le dock gardé en réserve. */
const LAYOUT_COOKIE = 'gestion-disposition';

export const metadata: Metadata = {
  title: { default: 'Gestion', template: '%s — Gestion' },
  robots: { index: false },
};

export default async function ManagementLayout({ children }: { children: ReactNode }) {
  const account = await requireAccount();
  // Clôture du dimanche faite au premier passage de la semaine (une seule fois).
  const prisma = requireDatabase();
  await closePreviousWeek(prisma).catch(() => undefined);
  // Ordre du menu choisi par la famille : le quotidien d'abord, l'administration en bas.
  const links: NavLink[] = [{ href: '/gestion', label: 'Accueil', icon: 'home' }];
  if (account.memberId) links.push({ href: '/gestion/moi', label: 'Mon espace', icon: 'user' });
  links.push(
    { href: '/gestion/activites', label: 'Mes actions', icon: 'bolt' },
    { href: '/gestion/braquages', label: 'Braquages', icon: 'vault' },
    { href: '/gestion/semaine', label: 'La semaine', icon: 'list' },
    { href: '/gestion/agenda', label: 'Agenda', icon: 'calendar' },
  );
  if (can(account, 'stock.view'))
    links.push(
      { href: '/gestion/stock', label: 'Stock', icon: 'box' },
      { href: '/gestion/armes', label: 'Armes', icon: 'target' },
    );
  if (can(account, 'contracts.view'))
    links.push({ href: '/gestion/contrats', label: 'Contrats', icon: 'contract' });
  if (can(account, 'accounting.view'))
    links.push({ href: '/gestion/comptabilite', label: 'Comptabilité', icon: 'ledger' });
  // Membres et comptes ne font qu'un (ADR 0016) : un seul onglet.
  if (can(account, 'members.view') || can(account, 'accounts.manage'))
    links.push({ href: '/gestion/membres', label: 'Membres', icon: 'users' });
  if (can(account, 'recruitment.view'))
    links.push({ href: '/gestion/recrutement', label: 'Recrutement', icon: 'userPlus' });
  if (can(account, 'permissions.manage'))
    links.push({ href: '/gestion/conseil', label: 'Conseil', icon: 'shield' });
  if (can(account, 'photos.manage'))
    links.push({ href: '/gestion/photos', label: 'Photos', icon: 'image' });
  if (can(account, 'settings.manage'))
    links.push({ href: '/gestion/reglages', label: 'Réglages', icon: 'gear' });

  const role = account.isOwner ? 'Propriétaire' : (account.grade?.name ?? 'Sans grade');
  const [jar, photos] = await Promise.all([cookies(), backdropPhotos()]);
  const shell =
    jar.get(LAYOUT_COOKIE)?.value === 'dock' ? (
      <DockShell
        links={links}
        username={account.username}
        role={role}
        logout={logout}
        weekEnd={weekRange().end.toISOString()}
        photos={photos}
      >
        {children}
      </DockShell>
    ) : (
      <GestionShell
        links={links}
        username={account.username}
        role={role}
        logout={logout}
        photos={photos}
      >
        {children}
      </GestionShell>
    );
  return (
    <>
      {/* Chargement « piratage » : seulement à la première entrée après la connexion. */}
      {jar.has(BOOT_COOKIE) && <GestionBoot cookie={BOOT_COOKIE} />}
      {shell}
      <PhotoZoom />
      {/* Mises à jour en direct (ADR 0025) et qui est en ligne, au bord droit (ADR 0031). */}
      <LiveRefresh />
      <OnlinePeople />
      <PasteImages />
      <HoverPrefetch />
    </>
  );
}
