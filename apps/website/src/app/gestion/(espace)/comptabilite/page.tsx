import type { Metadata } from 'next';
import { addLaundering, addLedgerEntry, deleteLedgerEntry } from '@/app/gestion/accounting-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Empty, Field, Select, Stat, StatGrid, Table } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { dollars, LEDGER_LABELS, MONEY_LABELS } from '@/config/management-labels';
import { launderingRate, summarize } from '@/server/accounting';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, formatDay, toParisInput, weekRange, weekStart } from '@/server/week';

export const metadata: Metadata = { title: 'Comptabilité' };

const HISTORY_WEEKS = 8;

function trend(current: number, previous: number) {
  if (previous === 0) return undefined;
  const change = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return `${change >= 0 ? '▲' : '▼'} ${Math.abs(change)} % vs semaine passée`;
}

export default async function AccountingPage() {
  const account = await requireAccount('accounting.view');
  const manage = can(account, 'accounting.manage');
  const prisma = requireDatabase();
  const week = weekRange();
  const historyStart = weekStart(
    new Date(week.start.getTime() - (HISTORY_WEEKS - 1) * 7 * 86_400_000),
  );

  const [all, recent] = await Promise.all([
    prisma.ledgerEntry.findMany({
      select: { kind: true, money: true, amount: true, cleanAmount: true, at: true },
    }),
    prisma.ledgerEntry.findMany({
      where: { at: { gte: historyStart } },
      orderBy: { at: 'desc' },
      take: 60,
      include: { createdBy: { select: { username: true } } },
    }),
  ]);

  const total = summarize(all);
  const inWeek = (start: Date, end: Date) => all.filter((e) => e.at >= start && e.at < end);
  const thisWeek = summarize(inWeek(week.start, week.end));
  const last = weekRange(new Date(week.start.getTime() - 12 * 3600 * 1000));
  const lastWeek = summarize(inWeek(last.start, last.end));

  // Historique : bénéfice des 8 dernières semaines.
  const history = [];
  let cursor = week.start;
  for (let i = 0; i < HISTORY_WEEKS; i++) {
    const range = weekRange(cursor);
    history.unshift({ start: range.start, ...summarize(inWeek(range.start, range.end)) });
    cursor = new Date(range.start.getTime() - 12 * 3600 * 1000);
  }
  const peak = Math.max(1, ...history.map((h) => Math.abs(h.profit)));
  const launderings = recent.filter((e) => e.kind === 'LAUNDERING');

  return (
    <>
      <PageHero photos={[managementBanners.bureau]} title="Comptabilité">
        Ce qui rentre, ce qui sort et le bénéfice de la semaine, calculés à partir des activités
        déclarées et des écritures ajoutées ici.
      </PageHero>

      <StatGrid>
        <Stat
          label="Entrées (semaine)"
          value={dollars(thisWeek.income)}
          note={trend(thisWeek.income, lastWeek.income)}
        />
        <Stat
          label="Sorties (semaine)"
          value={dollars(thisWeek.expense)}
          note={trend(thisWeek.expense, lastWeek.expense)}
        />
        <Stat
          label="Bénéfice (semaine)"
          value={dollars(thisWeek.profit)}
          tone={thisWeek.profit >= 0 ? 'good' : 'bad'}
          note={trend(thisWeek.profit, lastWeek.profit)}
        />
        <Stat
          label="Caisse"
          value={dollars(total.clean + total.dirty)}
          note={`${dollars(total.clean)} propre · ${dollars(total.dirty)} sale`}
        />
      </StatGrid>

      <Section title="Bénéfice des 8 dernières semaines">
        <div
          className="flex h-48 items-end gap-2 sm:gap-4"
          role="img"
          aria-label="Bénéfice par semaine"
        >
          {history.map((h) => (
            <div
              key={h.start.toISOString()}
              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
            >
              <span className="text-[0.7rem] tabular-nums text-ivoire/55">
                {h.profit ? dollars(h.profit) : ''}
              </span>
              <div
                className={
                  h.profit >= 0
                    ? 'w-full max-w-14 rounded-t-md bg-[linear-gradient(180deg,#d8c08a,#8a7142)]'
                    : 'w-full max-w-14 rounded-t-md bg-[linear-gradient(180deg,#a3434f,#6b1f2a)]'
                }
                style={{ height: `${Math.max(2, (Math.abs(h.profit) / peak) * 75)}%` }}
              />
              <span className="text-[0.7rem] text-ivoire/40">{formatDay(h.start)}</span>
            </div>
          ))}
        </div>
      </Section>

      {manage && (
        <Section title="Ajouter">
          <div className="grid gap-8 xl:grid-cols-2">
            <ActionForm
              action={addLedgerEntry}
              title="Entrée ou dépense"
              submit="Ajouter l’écriture"
              success="Écriture ajoutée."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Type">
                  <Select
                    name="kind"
                    options={[
                      { value: 'EXPENSE', label: 'Sortie (dépense)' },
                      { value: 'INCOME', label: 'Entrée' },
                    ]}
                  />
                </Field>
                <Field label="Argent">
                  <Select
                    name="money"
                    options={[
                      { value: 'DIRTY', label: 'Sale' },
                      { value: 'CLEAN', label: 'Propre' },
                    ]}
                  />
                </Field>
                <Field label="Libellé">
                  <input
                    name="label"
                    required
                    maxLength={120}
                    placeholder="Achat de graines, don…"
                    className={inputClass}
                  />
                </Field>
                <Field label="Montant ($)">
                  <input name="amount" type="number" min={1} required className={inputClass} />
                </Field>
                <Field label="Quand">
                  <input
                    name="at"
                    type="datetime-local"
                    defaultValue={toParisInput(new Date())}
                    className={inputClass}
                  />
                </Field>
              </div>
            </ActionForm>
            <ActionForm
              action={addLaundering}
              title="Blanchiment"
              submit="Ajouter le blanchiment"
              success="Blanchiment ajouté."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Argent sale donné ($)">
                  <input name="amount" type="number" min={1} required className={inputClass} />
                </Field>
                <Field label="Argent propre reçu ($)">
                  <input name="cleanAmount" type="number" min={0} required className={inputClass} />
                </Field>
                <Field label="Où / avec qui">
                  <input
                    name="label"
                    maxLength={120}
                    placeholder="Facultatif"
                    className={inputClass}
                  />
                </Field>
                <Field label="Quand">
                  <input
                    name="at"
                    type="datetime-local"
                    defaultValue={toParisInput(new Date())}
                    className={inputClass}
                  />
                </Field>
              </div>
            </ActionForm>
          </div>
        </Section>
      )}

      <Section title="Blanchiments récents">
        {launderings.length === 0 ? (
          <Empty>Aucun blanchiment ces 8 dernières semaines.</Empty>
        ) : (
          <Table head={['Quand', 'Où', 'Sale donné', 'Propre reçu', 'Taux']} minWidth={560}>
            {launderings.map((e) => (
              <tr key={e.id}>
                <td className="tabular-nums text-ivoire/55">{formatDateTime(e.at)}</td>
                <td>{e.label}</td>
                <td className="tabular-nums">{dollars(e.amount)}</td>
                <td className="tabular-nums">{dollars(e.cleanAmount ?? 0)}</td>
                <td>
                  <Badge tone="gold">{launderingRate(e.amount, e.cleanAmount ?? 0)} %</Badge>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title="Écritures">
        {recent.length === 0 ? (
          <Empty>
            Aucune écriture. Les gains déclarés dans Activités apparaîtront ici tout seuls.
          </Empty>
        ) : (
          <Table head={['Quand', 'Type', 'Libellé', 'Montant', 'Argent', '']} minWidth={680}>
            {recent.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap tabular-nums text-ivoire/55">
                  {formatDateTime(e.at)}
                </td>
                <td>
                  <Badge
                    tone={e.kind === 'INCOME' ? 'ok' : e.kind === 'EXPENSE' ? 'urgent' : 'gold'}
                  >
                    {LEDGER_LABELS[e.kind]}
                  </Badge>
                </td>
                <td>
                  {e.label}
                  <span className="block text-xs text-ivoire/35">
                    {e.activityId
                      ? 'Depuis une activité'
                      : `Par ${e.createdBy?.username ?? 'compte supprimé'}`}
                  </span>
                </td>
                <td className="tabular-nums">
                  {e.kind === 'EXPENSE' ? '−' : e.kind === 'INCOME' ? '+' : ''}
                  {dollars(e.amount)}
                </td>
                <td className="text-ivoire/60">
                  {e.kind === 'LAUNDERING' ? 'Sale → propre' : MONEY_LABELS[e.money]}
                </td>
                <td className="w-0">
                  {manage && !e.activityId && (
                    <form action={deleteLedgerEntry}>
                      <input type="hidden" name="id" value={e.id} />
                      <button type="submit" className={dangerButtonClass}>
                        Supprimer
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
    </>
  );
}
