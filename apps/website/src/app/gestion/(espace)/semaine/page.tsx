import type { Metadata } from 'next';
import { Empty, SubNav, Table } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { Cell, QuotaCell } from '@/components/gestion/WeekCells';
import { ACTION_SUGGESTIONS, count } from '@/config/management-labels';
import { loadTeamWeek } from '@/server/dashboard';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay, previousWeek, weekRange } from '@/server/week';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'La semaine' };

export default async function WeekPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  await requireAccount();
  const past = (await searchParams).vue === 'passee';
  const week = past ? previousWeek() : weekRange();
  const prisma = requireDatabase();
  const team = await loadTeamWeek(prisma, week);
  const showOthers = team.some((m) => m.otherActions > 0);
  const sum = (pick: (m: (typeof team)[number]) => number) =>
    team.reduce((total, m) => total + pick(m), 0);

  return (
    <>
      <PageTitle title="La semaine" />

      <SubNav
        clock
        base="/gestion/semaine"
        current={past ? 'passee' : 'cette'}
        items={[
          { key: 'cette', label: 'Cette semaine' },
          { key: 'passee', label: 'Semaine passée' },
        ]}
      />

      <Section
        title={`Semaine du ${formatDay(week.start)}`}
        action={
          <span className="text-[0.82rem] text-mute">
            {past ? 'Du lundi au dimanche' : 'Du lundi à aujourd’hui'}
          </span>
        }
      >
        {team.length === 0 ? (
          <Empty>Aucun membre pour l’instant.</Empty>
        ) : (
          <Table
            minWidth={showOthers ? 1240 : 1140}
            head={[
              '#',
              'Membre',
              ...ACTION_SUGGESTIONS,
              ...(showOthers ? ['Autres'] : []),
              'Labo',
              'Récolte',
              'Vente de drogue',
              'Braquage',
              'Gains',
              'Rémunération',
            ]}
          >
            {team.map((m, i) => (
              <tr key={m.id}>
                <td className={cn('w-10 tabular-nums', i === 0 ? 'text-ink' : 'text-mute')}>
                  {i + 1}
                </td>
                <th scope="row" className="text-left">
                  <span className="block text-ink">{m.name}</span>
                  <span className="block text-[0.78rem] text-mute">
                    {m.grade ?? 'Sans grade'}
                    {m.quota === 'held' && <span className="text-ok"> · quota fait</span>}
                    {m.quota === 'late' && <span className="text-danger"> · quota en retard</span>}
                    {m.quota === 'excused' && <span> · absent</span>}
                    {m.targets.actions > 0 && (
                      <span>
                        {' '}
                        · actions {count(m.actions)} / {count(m.targets.actions)}
                      </span>
                    )}
                  </span>
                </th>
                {m.byAction.map((n, j) => (
                  <Cell key={ACTION_SUGGESTIONS[j]} value={n} />
                ))}
                {showOthers && <Cell value={m.otherActions} />}
                <QuotaCell value={m.labs} target={m.targets.labs} />
                <QuotaCell value={m.harvest} target={m.targets.harvest} />
                <QuotaCell value={m.drugSales} target={m.targets.drugSales} />
                <Cell value={m.heists} />
                <Cell value={m.gains} money />
                <Cell value={m.pay} money />
              </tr>
            ))}
            <tr className="[&>*]:border-t [&>*]:border-ink/40 [&>*]:font-medium">
              <td />
              <th scope="row" className="text-left text-ink">
                Total
                <span className="block text-[0.78rem] font-normal text-mute">
                  {team.length} membre{team.length > 1 ? 's' : ''}
                </span>
              </th>
              {ACTION_SUGGESTIONS.map((name, j) => (
                <Cell key={name} value={sum((m) => m.byAction[j] ?? 0)} />
              ))}
              {showOthers && <Cell value={sum((m) => m.otherActions)} />}
              <Cell value={sum((m) => m.labs)} />
              <Cell value={sum((m) => m.harvest)} />
              <Cell value={sum((m) => m.drugSales)} />
              <Cell value={sum((m) => m.heists)} />
              <Cell value={sum((m) => m.gains)} money />
              <Cell value={sum((m) => m.pay)} money />
            </tr>
          </Table>
        )}
      </Section>
    </>
  );
}
