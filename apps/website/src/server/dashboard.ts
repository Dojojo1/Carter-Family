import 'server-only';
import type { IconName } from '@/components/gestion/Icon';
import { STATUS_LABELS } from '@/components/gestion/styles';
import { managementBanners as banners } from '@/config/assets';
import type { Photo } from '@/config/types';
import { can } from './permissions';
import { requireDatabase, type CurrentAccount } from './session';

const WEEK = 7 * 24 * 3600 * 1000;
const DONUT_COLORS = ['#6b1f2a', '#b89a56', '#d8c08a', '#8a7142', '#a3434f', '#5e4d2b'];
const relative = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

function timeAgo(date: Date, now: number) {
  const minutes = Math.round((date.getTime() - now) / 60_000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour');
  return relative.format(Math.round(hours / 24), 'day');
}

type Activity = { at: Date; icon: IconName; title: string; text: string; href: string };
export type RecentItem = Omit<Activity, 'at'> & { ago: string };

/** Données du tableau de bord, limitées à ce que le grade du compte peut voir. */
export async function loadDashboard(account: CurrentAccount) {
  const prisma = requireDatabase();
  const seeMembers = can(account, 'members.view');
  const seeAccounts = can(account, 'accounts.manage');
  const now = Date.now();

  const [members, accounts, grades] = await Promise.all([
    seeMembers
      ? prisma.member.findMany({
          select: {
            rpName: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            grade: { select: { name: true, rank: true } },
          },
        })
      : null,
    seeAccounts ? prisma.account.findMany({ select: { username: true, createdAt: true } }) : null,
    prisma.grade.count(),
  ]);

  // ───── Chiffres ─────
  const cards: {
    href: string;
    icon: IconName;
    label: string;
    value: number;
    note: string;
    photo: Photo;
    /** Hausse réelle : affichée en vert avec ▲, le reste reste neutre. */
    trend?: boolean;
  }[] = [];
  if (members) {
    const newThisWeek = members.filter((m) => now - m.createdAt.getTime() < WEEK).length;
    cards.push({
      href: '/gestion/membres',
      icon: 'users',
      label: 'Membres actifs',
      value: members.filter((m) => m.status === 'ACTIVE').length,
      note: newThisWeek ? `+${newThisWeek} cette semaine` : `${members.length} au total`,
      photo: banners.conseil,
      trend: newThisWeek > 0,
    });
    cards.push({
      href: '/gestion/membres',
      icon: 'users',
      label: 'Absents',
      value: members.filter((m) => m.status === 'ABSENT').length,
      note: 'en ce moment',
      photo: banners.bureau,
    });
  }
  if (accounts)
    cards.push({
      href: '/gestion/comptes',
      icon: 'key',
      label: 'Comptes',
      value: accounts.length,
      note: 'accès à la gestion',
      photo: banners.hall,
    });
  if (can(account, 'permissions.manage'))
    cards.push({
      href: '/gestion/autorisations',
      icon: 'shield',
      label: 'Grades',
      value: grades,
      note: 'hiérarchie',
      photo: banners.coffre,
    });

  // ───── Activité récente (données réelles) ─────
  const activity: Activity[] = [];
  for (const m of members ?? []) {
    activity.push({
      at: m.createdAt,
      icon: 'userPlus',
      title: 'Nouveau membre',
      text: `${m.rpName} a rejoint la famille.`,
      href: '/gestion/membres',
    });
    if (m.updatedAt.getTime() - m.createdAt.getTime() > 60_000)
      activity.push({
        at: m.updatedAt,
        icon: 'edit',
        title: 'Fiche mise à jour',
        text: `${m.rpName} · ${m.grade?.name ?? 'Sans grade'} · ${STATUS_LABELS[m.status]}`,
        href: '/gestion/membres',
      });
  }
  for (const a of accounts ?? [])
    activity.push({
      at: a.createdAt,
      icon: 'key',
      title: 'Nouveau compte',
      text: `Accès créé pour ${a.username}.`,
      href: '/gestion/comptes',
    });
  activity.sort((a, b) => b.at.getTime() - a.at.getTime());
  const recent = activity.slice(0, 5);

  // ───── Répartition par grade ─────
  const byGrade = new Map<string, { count: number; rank: number }>();
  for (const m of members ?? []) {
    const key = m.grade?.name ?? 'Sans grade';
    const entry = byGrade.get(key) ?? { count: 0, rank: m.grade?.rank ?? 999 };
    entry.count += 1;
    byGrade.set(key, entry);
  }
  const distribution = [...byGrade.entries()]
    .sort((a, b) => a[1].rank - b[1].rank)
    .map(([name, { count }], i) => ({
      name,
      count,
      color: DONUT_COLORS[i % DONUT_COLORS.length] ?? '#b89a56',
    }));
  const total = members?.length ?? 0;

  const recentItems: RecentItem[] = recent.map(({ at, ...item }) => ({
    ...item,
    ago: timeAgo(at, now),
  }));
  const statusCounts = members
    ? (['ACTIVE', 'ABSENT', 'LEFT'] as const).map((status) => ({
        status,
        count: members.filter((m) => m.status === status).length,
      }))
    : null;
  return { cards, recent: recentItems, distribution, total, statusCounts };
}
