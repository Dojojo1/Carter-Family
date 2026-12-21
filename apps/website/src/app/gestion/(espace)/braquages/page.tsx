import type { Metadata } from 'next';
import { HeistRecap } from '@/components/gestion/HeistRecap';
import { NoteFlow } from '@/components/gestion/NoteFlow';
import { NotingForBar } from '@/components/gestion/NotingFor';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { loadWeekHeists } from '@/server/dashboard';
import { notingFor } from '@/server/noting-for';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Braquages' };

/** Les braquages : les noter, et voir ceux de la famille cette semaine. */
export default async function HeistsPage() {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const week = weekRange();
  const canNote = can(account, 'activities.declare');
  // Un propriétaire peut noter pour un autre membre (ADR 0026) : il est alors compté d'office.
  const other = await notingFor(prisma, account);
  const doerId = other?.id ?? account.memberId;

  const [heists, people, members] = await Promise.all([
    loadWeekHeists(prisma, week),
    canNote
      ? prisma.member.findMany({
          where: { status: { not: 'LEFT' }, ...(doerId && { id: { not: doerId } }) },
          orderBy: { rpName: 'asc' },
          select: { id: true, rpName: true, avatarId: true },
        })
      : [],
    canNote && account.isOwner
      ? prisma.member.findMany({
          where: {
            status: { not: 'LEFT' },
            ...(account.memberId && { id: { not: account.memberId } }),
          },
          orderBy: { rpName: 'asc' },
          select: { id: true, rpName: true },
        })
      : [],
  ]);

  return (
    <>
      <PageTitle title="Braquages" />
      {members.length > 0 && (
        <NotingForBar
          members={members.map((m) => ({ id: m.id, name: m.rpName }))}
          current={other && { id: other.id, name: other.rpName }}
          back="braquages"
        />
      )}

      {canNote && (
        <Section id="noter" title="Noter un braquage" clock>
          <NoteFlow
            kinds={['HEIST']}
            items={[]}
            people={people.map((p) => ({ id: p.id, name: p.rpName, avatarId: p.avatarId }))}
          />
        </Section>
      )}

      <Section
        clock={!canNote}
        title="Cette semaine"
        action={
          <span className="text-[0.82rem] tabular-nums text-mute">
            {heists.list.length} braquage{heists.list.length > 1 ? 's' : ''}
          </span>
        }
      >
        <HeistRecap heists={heists} />
      </Section>
    </>
  );
}
