import 'server-only';
import { nextOccurrence } from './agenda';
import { summarize } from './accounting';
import { can } from './permissions';
import { QUOTAS, scores } from './quotas';
import { requireDatabase, type CurrentAccount } from './session';
import { readTolerance } from './settings';
import { openGaps, stockByWarehouse, stockLevel } from './stock';
import { weekRange } from './week';

const HISTORY_WEEKS = 8;
const DAY = 86_400_000;

/** Données de l'accueil, limitées à ce que le grade du compte peut voir. */
export async function loadDashboard(account: CurrentAccount) {
  const prisma = requireDatabase();
  const now = new Date();
  const week = weekRange(now);
  const historyStart = new Date(week.start.getTime() - (HISTORY_WEEKS - 1) * 7 * DAY);
  const seeStock = can(account, 'stock.view');
  const seeMoney = can(account, 'accounting.view');
  const seeGaps = can(account, 'justifications.manage');
  const memberId = account.memberId;

  const [ledger, stock, items, gaps, tolerance, weekScores, members, events] = await Promise.all([
    seeMoney
      ? prisma.ledgerEntry.findMany({
          select: { kind: true, money: true, amount: true, cleanAmount: true, at: true },
        })
      : null,
    seeStock ? stockByWarehouse(prisma) : null,
    prisma.item.findMany({
      select: { id: true, name: true, category: true, urgentBelow: true, okUpTo: true },
    }),
    seeGaps ? openGaps(prisma) : memberId ? openGaps(prisma, { memberId }) : [],
    readTolerance(prisma),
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

  // ───── Argent : semaine en cours, semaine passée, huit semaines ─────
  let money = null;
  if (ledger) {
    const inRange = (start: Date, end: Date) => ledger.filter((e) => e.at >= start && e.at < end);
    const history = Array.from({ length: HISTORY_WEEKS }, (_, i) => {
      const start = new Date(historyStart.getTime() + i * 7 * DAY);
      const range = weekRange(new Date(start.getTime() + DAY / 2));
      return { start: range.start, ...summarize(inRange(range.start, range.end)) };
    });
    const current = history.at(-1) ?? { profit: 0, dirty: 0 };
    const previous = history.at(-2)?.profit ?? 0;
    money = {
      profit: current.profit,
      dirty: summarize(ledger).dirty,
      change: previous
        ? Math.round(((current.profit - previous) / Math.abs(previous)) * 100)
        : null,
      history,
    };
  }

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

  // ───── Comptes à rendre ─────
  const open = gaps
    .filter((g) => g.open > tolerance)
    .sort((a, b) => b.open - a.open)
    .map((g) => ({
      key: `${g.memberId}:${g.itemId}`,
      memberId: g.memberId,
      itemId: g.itemId,
      who: memberById.get(g.memberId)?.rpName ?? 'Membre parti',
      avatarId: memberById.get(g.memberId)?.avatarId ?? null,
      item: itemById.get(g.itemId)?.name ?? 'Objet supprimé',
      open: g.open,
      asked: g.askedAt !== null,
    }));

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
    money,
    goods: goods.slice(0, 6),
    gaps: open,
    gapsScope: seeGaps ? ('all' as const) : ('mine' as const),
    ranking,
    quotas: { held: quotasHeld, set: quotasSet },
    myMissing,
    agenda,
    can: { stock: seeStock, money: seeMoney, gaps: seeGaps },
  };
}
