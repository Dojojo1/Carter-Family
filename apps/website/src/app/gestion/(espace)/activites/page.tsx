import type { Metadata } from 'next';
import { deleteActivity } from '@/app/gestion/activity-actions';
import { Empty, Stat, StatGrid, SubNav } from '@/components/gestion/bits';
import { NoteFlow } from '@/components/gestion/NoteFlow';
import { NotingForBar } from '@/components/gestion/NotingFor';
import { PageTitle } from '@/components/gestion/PageClock';
import { TraceSlot } from '@/components/gestion/CircuitTraces';
import { Section, frameClass } from '@/components/gestion/Panel';

import { ACTIVITY_LABELS, count, dollars } from '@/config/management-labels';
import { notingFor } from '@/server/noting-for';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, weekRange } from '@/server/week';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

export const metadata: Metadata = { title: 'Mes actions' };

type Kind = keyof typeof ACTIVITY_LABELS;

const include = {
  participants: { include: { member: { select: { rpName: true } } } },
  lines: { include: { item: { select: { name: true } } } },
  createdBy: { select: { username: true, member: { select: { id: true, rpName: true } } } },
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
  // Un propriétaire peut noter pour un autre membre (ADR 0026) : la page devient alors la sienne.
  const other = await notingFor(prisma, account);
  const doerId = other?.id ?? account.memberId;
  const doerAccountId = other ? (other.account?.id ?? null) : account.id;
  // Ses actions : celles où il est compté, et celles notées sans participant par son compte.
  const mine = {
    OR: [
      ...(doerId ? [{ participants: { some: { memberId: doerId } } }] : []),
      ...(doerAccountId ? [{ createdById: doerAccountId, participants: { none: {} } }] : []),
    ],
  };

  const [me, people, members, items, crews, myWeek, family] = await Promise.all([
    doerId ? prisma.member.findUnique({ where: { id: doerId }, select: { rpName: true } }) : null,
    prisma.member.findMany({
      where: { status: { not: 'LEFT' }, ...(doerId && { id: { not: doerId } }) },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true, avatarId: true },
    }),
    // les membres pour qui un propriétaire peut noter
    account.isOwner
      ? prisma.member.findMany({
          where: {
            status: { not: 'LEFT' },
            ...(account.memberId && { id: { not: account.memberId } }),
          },
          orderBy: { rpName: 'asc' },
          select: { id: true, rpName: true },
        })
      : [],
    prisma.item.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, category: true },
    }),
    // Groupes connus pour les transacs, les plus utilisés d'abord (ADR 0027).
    prisma.crew.findMany({ orderBy: { activities: { _count: 'desc' } }, select: { name: true } }),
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
  const current = other && { id: other.id, name: other.rpName };

  const list = (rows: typeof family, empty: string) =>
    rows.length === 0 ? (
      <Empty>{empty}</Empty>
    ) : (
      <ul>
        {rows.map((a) => {
          // en tête, le membre qui a fait l'action : celui qui l'a notée s'il en fait partie,
          // sinon le premier compté (action notée pour lui par un propriétaire)
          const lead =
            a.participants.find((p) => p.memberId === a.createdBy?.member?.id) ?? a.participants[0];
          const author =
            lead?.member.rpName ??
            a.createdBy?.member?.rpName ??
            a.createdBy?.username ??
            'Compte supprimé';
          const others = a.participants.filter((p) => p !== lead).map((p) => p.member.rpName);
          return (
            <Removable
              action={deleteActivity}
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
                {(a.createdById === account.id || canModerate) && <RemoveButton id={a.id} />}
              </div>
            </Removable>
          );
        })}
      </ul>
    );

  return (
    <>
      <PageTitle title={`Mes actions, ${name}`} />
      {account.isOwner && members.length > 0 && (
        <NotingForBar
          members={members.map((m) => ({ id: m.id, name: m.rpName }))}
          current={current}
          back="activites"
        />
      )}

      <StatGrid clock>
        <Stat label="Rapporté" value={dollars(brought)} note="Cette semaine, hors transacs" />
        <Stat label="Actions" value={count(myWeek.length)} note="Notées cette semaine" />
      </StatGrid>

      {kinds.length > 0 && (
        <Section
          id="noter"
          title={
            current
              ? `Qu’est-ce que ${current.name} a fait\u00a0?`
              : 'Qu’est-ce que tu as fait\u00a0?'
          }
        >
          <NoteFlow
            kinds={kinds}
            items={items}
            crews={crews.map((c) => c.name)}
            people={people.map((p) => ({ id: p.id, name: p.rpName, avatarId: p.avatarId }))}
          />
        </Section>
      )}

      <div id="liste" className={frameClass}>
        <SubNav
          base="/gestion/activites"
          hash="#liste"
          current={showFamily ? 'famille' : 'moi'}
          items={[
            {
              key: 'moi',
              label: current ? `Semaine de ${current.name}` : 'Ma semaine',
              count: myWeek.length,
            },
            { key: 'famille', label: 'Le reste de la famille' },
          ]}
        />
        <div className="mt-2">
          {showFamily
            ? list(family, 'Les autres membres n’ont encore rien noté.')
            : list(myWeek, 'Rien pour l’instant. Touche ce que tu as fait, plus haut.')}
        </div>
        <TraceSlot />
      </div>
    </>
  );
}
