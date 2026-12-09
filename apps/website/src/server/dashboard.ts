import 'server-only';
import { ACTION_SUGGESTIONS, HEIST_SUGGESTIONS } from '@/config/management-labels';
import { nextOccurrence } from './agenda';
import { can } from './permissions';
import { QUOTAS, scores } from './quotas';
import type { DatabaseConnection } from '@carter-family/database';
import { requireDatabase, type CurrentAccount } from './session';
import { stockByWarehouse, stockLevel } from './stock';
import { weekRange } from './week';

const DAY = 86_400_000;

/** Données de l'accueil (marchandise, classement, quotas, agenda), limitées à ce que le grade du compte peut voir. */
export async function loadDashboard(account: CurrentAccount) {
  const prisma = requireDatabase();
  const now = new Date();
  const week = weekRange(now);
  const seeStock = can(account, 'stock.view');
  const memberId = account.memberId;

  const [stock, items, weekActions, weekScores, members, events] = await Promise.all([
    seeStock ? stockByWarehouse(prisma) : null,
    prisma.item.findMany({
      select: { id: true, name: true, category: true, urgentBelow: true, okUpTo: true },
    }),
    prisma.activity.count({ where: { at: { gte: week.start, lt: week.end } } }),
    scores(prisma, week),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      select: { id: true, rpName: true, avatarId: true, grade: true },
    }),
    prisma.event.findMany({
      where: { OR: [{ scope: 'FAMILY' }, { ownerId: account.id }] },
      select: {
        id: true,
        title: true,
        description: true,
        startsAt: true,
        repeatWeekly: true,
        scope: true,
      },
    }),
  ]);
  const itemById = new Map(items.map((i) => [i.id, i]));
  const memberById = new Map(members.map((m) => [m.id, m]));

  // ───── Marchandise : total par objet, l'urgent d'abord ─────
  let goods: {
    id: string;
    name: string;
    category: string;
    quantity: number;
    places: number;
    level: ReturnType<typeof stockLevel>;
  }[] = [];
  if (stock) {
    const totals = new Map<string, { quantity: number; places: number }>();
    for (const byItem of stock.values())
      for (const [itemId, qty] of byItem) {
        const t = totals.get(itemId) ?? { quantity: 0, places: 0 };
        t.quantity += qty;
        if (qty > 0) t.places += 1;
        totals.set(itemId, t);
      }
    const rank = { urgent: 0, high: 1, ok: 2 } as const;
    goods = [...totals.entries()]
      .map(([id, t]) => {
        const item = itemById.get(id);
        return item
          ? {
              id,
              name: item.name,
              category: item.category,
              ...t,
              level: stockLevel(t.quantity, item),
            }
          : null;
      })
      .filter(
        (g): g is NonNullable<typeof g> => g !== null && (g.quantity > 0 || g.level === 'urgent'),
      )
      .sort(
        (a, b) =>
          (a.level ? rank[a.level] : 3) - (b.level ? rank[b.level] : 3) || b.quantity - a.quantity,
      );
  }

  // ───── Classement et quotas ─────
  const ranking = members
    .map((m) => ({
      id: m.id,
      name: m.rpName,
      avatarId: m.avatarId,
      gains: weekScores.get(m.id)?.gains ?? 0,
    }))
    .sort((a, b) => b.gains - a.gains)
    .slice(0, 5);
  let quotasHeld = 0;
  let quotasSet = 0;
  for (const m of members) {
    const grade = m.grade;
    if (!grade || !QUOTAS.some((q) => grade[q.field] > 0)) continue;
    quotasSet += 1;
    const s = weekScores.get(m.id);
    if (QUOTAS.every((q) => (s?.[q.key] ?? 0) >= grade[q.field])) quotasHeld += 1;
  }
  const me = memberId ? memberById.get(memberId) : undefined;
  const myMissing = me?.grade
    ? QUOTAS.filter((q) => {
        const target = me.grade?.[q.field] ?? 0;
        return target > 0 && (weekScores.get(me.id)?.[q.key] ?? 0) < target;
      }).map((q) => q.label.toLowerCase())
    : [];

  // ───── Agenda : les trois prochains ─────
  const agenda = events
    .map((e) => ({ ...e, next: nextOccurrence(e.startsAt, e.repeatWeekly, now) }))
    .filter((e): e is typeof e & { next: Date } => e.next !== null)
    .sort((a, b) => a.next.getTime() - b.next.getTime())
    .slice(0, 3);

  const left = week.end.getTime() - now.getTime();
  return {
    week,
    closesIn: { days: Math.floor(left / DAY), hours: Math.floor((left % DAY) / 3_600_000) },
    goods: goods.slice(0, 6),
    weekActions,
    ranking,
    quotas: { held: quotasHeld, set: quotasSet },
    myMissing,
    agenda,
    can: { stock: seeStock },
  };
}

/** La semaine de chacun : tout le monde, du plus rapporté au moins. */
export async function loadTeamWeek(prisma: DatabaseConnection['prisma'], week = weekRange()) {
  const [weekScores, members, actions] = await Promise.all([
    scores(prisma, week),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      select: { id: true, rpName: true, avatarId: true, grade: true },
    }),
    prisma.activity.findMany({
      where: { kind: 'ACTION', at: { gte: week.start, lt: week.end } },
      select: { label: true, participants: { select: { memberId: true } } },
    }),
  ]);
  // Actions comptées par nom (ATM, Go Fast…) ; un nom hors liste va dans « Autres ».
  const byAction = new Map<string, number[]>();
  for (const a of actions) {
    const index = ACTION_SUGGESTIONS.findIndex(
      (name) => name.toLowerCase() === a.label.trim().toLowerCase(),
    );
    for (const { memberId } of a.participants) {
      const counts = byAction.get(memberId) ?? Array(ACTION_SUGGESTIONS.length + 1).fill(0);
      counts[index === -1 ? ACTION_SUGGESTIONS.length : index] += 1;
      byAction.set(memberId, counts);
    }
  }
  return members
    .map((m) => {
      const s = weekScores.get(m.id);
      const counts = byAction.get(m.id) ?? Array(ACTION_SUGGESTIONS.length + 1).fill(0);
      const targets = m.grade ? QUOTAS.filter((q) => (m.grade?.[q.field] ?? 0) > 0) : [];
      return {
        id: m.id,
        name: m.rpName,
        avatarId: m.avatarId,
        grade: m.grade?.name ?? null,
        gains: s?.gains ?? 0,
        labs: s?.labs ?? 0,
        harvest: s?.harvest ?? 0,
        drugSales: s?.drugSales ?? 0,
        actions: s?.actions ?? 0,
        heists: s?.heists ?? 0,
        byAction: counts.slice(0, ACTION_SUGGESTIONS.length),
        otherActions: counts[ACTION_SUGGESTIONS.length] ?? 0,
        /** Objectif du grade pour chaque quota (0 = pas de quota). */
        targets: Object.fromEntries(QUOTAS.map((q) => [q.key, m.grade?.[q.field] ?? 0])) as Record<
          (typeof QUOTAS)[number]['key'],
          number
        >,
        quota: targets.length
          ? targets.every((q) => (s?.[q.key] ?? 0) >= (m.grade?.[q.field] ?? 0))
            ? ('held' as const)
            : ('late' as const)
          : null,
      };
    })
    .sort((a, b) => b.gains - a.gains || a.name.localeCompare(b.name, 'fr'));
}

/** Braquages de la semaine : chacun avec ses participants et son gain, et un total par lieu. */
export async function loadWeekHeists(prisma: DatabaseConnection['prisma'], week = weekRange()) {
  const heists = await prisma.activity.findMany({
    where: { kind: 'HEIST', at: { gte: week.start, lt: week.end } },
    orderBy: { at: 'desc' },
    select: {
      id: true,
      at: true,
      label: true,
      amount: true,
      participants: { select: { member: { select: { rpName: true } } } },
    },
  });
  const list = heists.map((h) => ({
    id: h.id,
    at: h.at,
    place: h.label || 'Autre',
    amount: h.amount,
    people: h.participants.map((p) => p.member.rpName),
  }));
  const places = [...HEIST_SUGGESTIONS, ...new Set(list.map((h) => h.place))]
    .filter((place, i, all) => all.indexOf(place) === i)
    .map((place) => {
      const of = list.filter((h) => h.place === place);
      return { place, count: of.length, gains: of.reduce((sum, h) => sum + h.amount, 0) };
    });
  return { list, places };
}
