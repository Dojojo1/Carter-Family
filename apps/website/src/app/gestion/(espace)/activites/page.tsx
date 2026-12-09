import type { Metadata } from 'next';
import { deleteActivity } from '@/app/gestion/activity-actions';
import { Empty, Stat, StatGrid, SubNav } from '@/components/gestion/bits';
import { NoteFlow } from '@/components/gestion/NoteFlow';
import { PageHero } from '@/components/gestion/PageHero';
import { dangerButtonClass } from '@/components/gestion/styles';
import { ACTIVITY_LABELS, count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Mes actions' };

type Kind = keyof typeof ACTIVITY_LABELS;

const include = {
  participants: { include: { member: { select: { rpName: true } } } },
  lines: { include: { item: { select: { name: true } } } },
  createdBy: { select: { username: true, member: { select: { rpName: true } } } },
} as const;

export default async function MyActionsPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const account = await requireAccount();
  const showFamily = (await searchParams).vue === 'famille';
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
  const canModerate = can(account, 'accounting.manage');
  // Mes actions : celles que j'ai notées, et celles où un autre m'a compté.
  const mine = {
    OR: [
      { createdById: account.id },
      ...(account.memberId ? [{ participants: { some: { memberId: account.memberId } } }] : []),
    ],
  };

  const [me, people, items, myWeek, family] = await Promise.all([
    account.memberId
      ? prisma.member.findUnique({ where: { id: account.memberId }, select: { rpName: true } })
      : null,
    prisma.member.findMany({
      where: {
        status: { not: 'LEFT' },
        ...(account.memberId && { id: { not: account.memberId } }),
      },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true, avatarId: true },
    }),
    prisma.item.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, category: true },
    }),
    prisma.activity.findMany({
      where: { ...mine, at: { gte: week.start, lt: week.end } },
      orderBy: { at: 'desc' },
      include,
    }),
    // Le reste de la famille : sans mes actions, déjà dans « Ma semaine ».
    prisma.activity.findMany({ where: { NOT: mine }, orderBy: { at: 'desc' }, take: 30, include }),
  ]);
  const brought = myWeek.reduce((s, a) => s + (a.kind === 'TRANSACTION' ? 0 : a.amount), 0);
  const name = me?.rpName ?? account.username;

  const list = (rows: typeof family, empty: string) =>
    rows.length === 0 ? (
      <Empty>{empty}</Empty>
    ) : (
      <ul>
        {rows.map((a) => {
          const author = a.createdBy?.member?.rpName ?? a.createdBy?.username ?? 'Compte supprimé';
          const others = a.participants
            .map((p) => p.member.rpName)
            .filter((n) => n !== a.createdBy?.member?.rpName);
          return (
            <li
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b border-line py-4"
            >
              <div className="min-w-0">
                <p className="text-[1.02rem]">
                  {author}{' '}
                  <span className="text-mute">
                    · {ACTIVITY_LABELS[a.kind]}
                    {a.label && ` · ${a.label}`}
                  </span>
                </p>
                <p className="mt-0.5 text-[0.85rem] text-mute">
                  {[
                    a.lines
                      .map((l) => `${l.produced ? '+' : '−'}${count(l.quantity)} ${l.item.name}`)
                      .join(', '),
                    others.length ? `avec ${others.join(', ')}` : '',
                    formatDateTime(a.at),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {a.note && <p className="mt-1 text-[0.85rem] italic text-mute">{a.note}</p>}
              </div>
              <div className="flex flex-col items-end">
                {a.amount > 0 && (
                  <span className="font-didone text-[1.5rem] leading-none tabular-nums">
                    {dollars(a.amount)}
                  </span>
                )}
                {(a.createdById === account.id || canModerate) && (
                  <form action={deleteActivity}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className={dangerButtonClass}>
                      Supprimer
                    </button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    );

  return (
    <>
      <PageHero
        title={
          <span>
            Mes actions, <i className="text-mute">{name}.</i>
          </span>
        }
      >
        Note ici ce que tu fais pour la famille. Ça compte pour ta semaine, la caisse et le
        classement.
      </PageHero>

      <StatGrid>
        <Stat label="Rapporté" value={dollars(brought)} note="Cette semaine, hors transacs" />
        <Stat label="Actions" value={count(myWeek.length)} note="Notées cette semaine" />
      </StatGrid>

      {kinds.length > 0 && (
        <section aria-labelledby="noter">
          <h2 id="noter" className="mb-5 font-didone text-[1.7rem]">
            Qu’est-ce que tu as fait&nbsp;?
          </h2>
          <NoteFlow
            kinds={kinds}
            items={items}
            people={people.map((p) => ({ id: p.id, name: p.rpName, avatarId: p.avatarId }))}
          />
        </section>
      )}

      <div id="liste" className="scroll-mt-8">
        <SubNav
          base="/gestion/activites"
          hash="#liste"
          current={showFamily ? 'famille' : 'moi'}
          items={[
            { key: 'moi', label: 'Ma semaine', count: myWeek.length },
            { key: 'famille', label: 'Le reste de la famille' },
          ]}
        />
        <div className="mt-2">
          {showFamily
            ? list(family, 'Les autres membres n’ont encore rien noté.')
            : list(myWeek, 'Rien pour l’instant. Touche ce que tu as fait, plus haut.')}
        </div>
      </div>
    </>
  );
}
