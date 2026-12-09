import type { Metadata } from 'next';
import { HeistRecap } from '@/components/gestion/HeistRecap';
import { NoteFlow } from '@/components/gestion/NoteFlow';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { HEIST_MAX_PEOPLE } from '@/config/management-labels';
import { loadWeekHeists } from '@/server/dashboard';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay, weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Braquages' };

/** Les braquages : les noter, et voir ceux de la famille cette semaine. */
export default async function HeistsPage() {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const week = weekRange();
  const canNote = can(account, 'activities.declare');

  const [heists, people] = await Promise.all([
    loadWeekHeists(prisma, week),
    canNote
      ? prisma.member.findMany({
          where: {
            status: { not: 'LEFT' },
            ...(account.memberId && { id: { not: account.memberId } }),
          },
          orderBy: { rpName: 'asc' },
          select: { id: true, rpName: true, avatarId: true },
        })
      : [],
  ]);

  return (
    <>
      <PageHero title="Braquages">
        Les braquages de la famille depuis le lundi {formatDay(week.start)}. Jusqu’à{' '}
        {HEIST_MAX_PEOPLE} participants par braquage, celui qui note compris.
      </PageHero>

      {canNote && (
        <section aria-labelledby="noter" className="-mt-4">
          <h2 id="noter" className="mb-5 font-didone text-[1.7rem]">
            Noter un braquage
          </h2>
          <NoteFlow
            kinds={['HEIST']}
            items={[]}
            people={people.map((p) => ({ id: p.id, name: p.rpName, avatarId: p.avatarId }))}
          />
        </section>
      )}

      <Section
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
