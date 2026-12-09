import type { Metadata } from 'next';
import { saveQuotas } from '@/app/gestion/quota-actions';
import { Empty, Help, SubNav, Table } from '@/components/gestion/bits';
import { Submit } from '@/components/gestion/forms';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { ACTION_SUGGESTIONS, count, dollars } from '@/config/management-labels';
import { loadTeamWeek } from '@/server/dashboard';
import { can } from '@/server/permissions';
import { QUOTAS } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay, previousWeek, weekRange } from '@/server/week';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'La semaine' };

/** Nombre grisé quand il vaut zéro, pour que ce qui a été fait ressorte. */
function Cell({ value, money = false }: { value: number; money?: boolean }) {
  return (
    <td className={cn('tabular-nums', value === 0 ? 'text-mute/60' : 'text-ink')}>
      {money ? dollars(value) : count(value)}
    </td>
  );
}

/** Nombre suivi d'un quota : vert s'il est atteint, rouge sinon ; normal sans quota. */
function QuotaCell({ value, target }: { value: number; target: number }) {
  if (target === 0) return <Cell value={value} />;
  return (
    <td className="whitespace-nowrap tabular-nums">
      <span className={value >= target ? 'text-ok' : 'text-danger'}>{count(value)}</span>
      <span className="text-mute"> / {count(target)}</span>
    </td>
  );
}

export default async function WeekPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const account = await requireAccount();
  const past = (await searchParams).vue === 'passee';
  const week = past ? previousWeek() : weekRange();
  const prisma = requireDatabase();
  const manageQuotas = can(account, 'permissions.manage');
  const [team, grades] = await Promise.all([
    loadTeamWeek(prisma, week),
    manageQuotas ? prisma.grade.findMany({ orderBy: { rank: 'asc' } }) : [],
  ]);
  const showOthers = team.some((m) => m.otherActions > 0);
  const sum = (pick: (m: (typeof team)[number]) => number) =>
    team.reduce((total, m) => total + pick(m), 0);

  return (
    <>
      <PageHero title="La semaine">
        Qui a fait quoi, classé du plus rapporté au moins, et où chacun en est de ses quotas. Remise
        à zéro le dimanche à minuit.
      </PageHero>

      <SubNav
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
            minWidth={showOthers ? 1120 : 1020}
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
            </tr>
          </Table>
        )}
      </Section>

      {manageQuotas && (
        <Section title="Quotas par grade">
          <Help>
            Objectif de la semaine pour chaque grade (0 = pas de quota). Le dimanche à minuit, un
            avertissement est posé tout seul à chaque membre actif qui ne les a pas faits.
          </Help>
          {grades.length === 0 ? (
            <Empty>Ajoute d’abord des grades dans « Le conseil des Accès ».</Empty>
          ) : (
            <form action={saveQuotas} className="flex flex-col gap-5">
              <Table head={['Grade', ...QUOTAS.map((q) => q.label)]}>
                {grades.map((g) => (
                  <tr key={g.id}>
                    <th scope="row" className="text-left font-normal text-ink">
                      {g.name}
                    </th>
                    {QUOTAS.map((q) => (
                      <td key={q.key}>
                        <input
                          name={`${q.field}:${g.id}`}
                          type="number"
                          min={0}
                          defaultValue={g[q.field]}
                          aria-label={`${g.name} : ${q.label}`}
                          className={`${inputClass} h-10 w-28`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </Table>
              <div>
                <Submit>Enregistrer les quotas</Submit>
              </div>
            </form>
          )}
        </Section>
      )}
    </>
  );
}
