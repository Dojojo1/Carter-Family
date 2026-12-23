import type { Metadata } from 'next';
import { Empty, Stat, StatRow } from '@/components/gestion/bits';
import { DrugIcon } from '@/components/gestion/DrugIcon';
import { NoteFlow } from '@/components/gestion/NoteFlow';
import { NotingForBar } from '@/components/gestion/NotingFor';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { ACTIVITY_LABELS, count, dollars } from '@/config/management-labels';
import { loadNoting } from '@/server/noting-for';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { visibleWarehouses } from '@/server/warehouse-access';
import { readStock, stockLevel } from '@/server/stock';
import { weekRange } from '@/server/week';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Mes actions' };

type Kind = keyof typeof ACTIVITY_LABELS;

/** Noter ce qu'on a fait, voir sa semaine en deux chiffres et ce qui reste en drogue. */
export default async function MyActionsPage() {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const week = weekRange();
  // Les braquages se notent dans leur propre onglet.
  const kinds = (Object.keys(ACTIVITY_LABELS) as Kind[]).filter((k) =>
    k === 'HEIST'
      ? false
      : k === 'TRANSACTION'
        ? can(account, 'transactions.declare')
        : can(account, 'activities.declare'),
  );
  const seeStock = can(account, 'stock.view');
  // Un propriétaire peut noter pour un autre membre (ADR 0026) : la page devient alors la sienne.
  const noting = await loadNoting(prisma, account);
  const { other, doerId, current } = noting;
  const doerAccountId = other ? (other.account?.id ?? null) : account.id;
  // Ses actions : celles où il est compté, et celles notées sans participant par son compte.
  const mine = {
    OR: [
      ...(doerId ? [{ participants: { some: { memberId: doerId } } }] : []),
      ...(doerAccountId ? [{ createdById: doerAccountId, participants: { none: {} } }] : []),
    ],
  };

  const [me, items, crews, myWeek, stock] = await Promise.all([
    doerId ? prisma.member.findUnique({ where: { id: doerId }, select: { rpName: true } }) : null,
    prisma.item.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, category: true, urgentBelow: true, okUpTo: true },
    }),
    // Groupes connus pour les transacs, les plus utilisés d'abord (ADR 0027).
    prisma.crew.findMany({ orderBy: { activities: { _count: 'desc' } }, select: { name: true } }),
    prisma.activity.findMany({
      where: { ...mine, at: { gte: week.start, lt: week.end } },
      select: { kind: true, amount: true },
    }),
    seeStock ? readStock(prisma, visibleWarehouses(account)) : null,
  ]);
  const brought = myWeek.reduce((s, a) => s + (a.kind === 'TRANSACTION' ? 0 : a.amount), 0);
  const name = me?.rpName ?? account.username;
  const drugs = stock
    ? items
        .filter((i) => i.category === 'DRUGS')
        .map((i) => ({ ...i, total: stock.total(i.id), level: stockLevel(stock.total(i.id), i) }))
        // ce qui reste d'abord, du plus gros stock au plus petit ; les drogues épuisées ensuite
        .sort((a, b) => Math.max(b.total, 0) - Math.max(a.total, 0) || a.name.localeCompare(b.name))
    : [];

  return (
    <>
      <PageTitle title={`Mes actions, ${name}`} />
      {noting.choices.length > 0 && (
        <NotingForBar members={noting.choices} current={current} back="activites" />
      )}

      <Section
        id="noter"
        clock
        title={
          kinds.length === 0
            ? 'Ma semaine'
            : current
              ? `Qu’est-ce que ${current.name} a fait\u00a0?`
              : 'Qu’est-ce que tu as fait\u00a0?'
        }
      >
        <StatRow className={kinds.length > 0 ? 'mb-7' : undefined}>
          <Stat label="Rapporté" value={dollars(brought)} note="Cette semaine, hors transacs" />
          <Stat label="Actions" value={count(myWeek.length)} note="Notées cette semaine" />
        </StatRow>
        {kinds.length > 0 && (
          <NoteFlow
            kinds={kinds}
            items={items}
            crews={crews.map((c) => c.name)}
            people={noting.people}
          />
        )}
      </Section>

      {seeStock && (
        <Section title="Stock de drogue" action="Tous entrepôts">
          {drugs.length === 0 ? (
            <Empty>Aucune drogue dans le Catalogue.</Empty>
          ) : (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {drugs.map((d) => (
                <li
                  key={d.id}
                  className="flex min-w-0 items-center gap-4 rounded-[0.875rem] bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                >
                  <span
                    className={cn(
                      'grid size-12 shrink-0 place-items-center rounded-xl',
                      d.total > 0 ? 'bg-or/[0.08] text-or' : 'bg-white/[0.04] text-mute',
                    )}
                  >
                    <DrugIcon name={d.name} className="size-8" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[0.95rem] text-ink">{d.name}</p>
                    <p
                      className={cn(
                        'font-didone text-[1.5rem] leading-tight tabular-nums',
                        d.level === 'urgent'
                          ? 'g-alert text-danger'
                          : d.total > 0
                            ? 'g-metal'
                            : 'text-mute',
                      )}
                    >
                      {count(d.total)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
    </>
  );
}
