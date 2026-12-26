import type { Metadata } from 'next';
import Link from 'next/link';
import {
  addLaundering,
  addLedgerEntry,
  deleteLedgerEntry,
  payMember,
  validateLaundering,
} from '@/app/gestion/accounting-actions';
import { LaunderingFields } from '@/components/gestion/LaunderingFields';
import { DateTimeField } from '@/components/gestion/DateTimeField';
import { ActionForm } from '@/components/gestion/ActionForm';
import {
  Badge,
  Empty,
  Field,
  Select,
  Stat,
  StatGrid,
  SubNav,
  Table,
} from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass, linkClass } from '@/components/gestion/styles';
import { dollars, LEDGER_LABELS, MONEY_LABELS } from '@/config/management-labels';
import { launderingRate, summarize } from '@/server/accounting';
import { weekPay } from '@/server/pay';
import { weekRecap } from '@/server/week-recap';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import {
  formatDateTime,
  formatDay,
  previousWeek,
  toParisInput,
  weekRange,
  weekStart,
} from '@/server/week';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

export const metadata: Metadata = { title: 'Comptabilité' };

const HISTORY_WEEKS = 8;

function trend(current: number, previous: number) {
  if (previous === 0) return undefined;
  const change = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return `${change >= 0 ? '▲' : '▼'} ${Math.abs(change)} % vs semaine passée`;
}

type Entry = {
  id: string;
  kind: 'INCOME' | 'EXPENSE' | 'LAUNDERING';
  money: 'CLEAN' | 'DIRTY';
  amount: number;
  cleanAmount: number | null;
  pending: boolean;
  label: string;
  at: Date;
  activityId: string | null;
  createdBy: { username: string } | null;
};

function EntryTable({ entries, manage }: { entries: Entry[]; manage: boolean }) {
  return (
    <Table head={['Quand', 'Type', 'Libellé', 'Montant', 'Argent', '']} minWidth={680}>
      {entries.map((e) => (
        <Removable as="tr" action={deleteLedgerEntry} key={e.id}>
          <td className="whitespace-nowrap tabular-nums text-mute">{formatDateTime(e.at)}</td>
          <td>
            <Badge tone={e.kind === 'INCOME' ? 'ok' : e.kind === 'EXPENSE' ? 'urgent' : 'gold'}>
              {LEDGER_LABELS[e.kind]}
            </Badge>
            {e.pending && (
              <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-or">
                En cours
              </span>
            )}
          </td>
          <td>
            {e.label}
            <span className="block text-xs text-mute">
              {e.kind === 'LAUNDERING' &&
                `${dollars(e.cleanAmount ?? 0)} propre ${e.pending ? 'attendu' : 'reçu'} · taux ${launderingRate(e.amount, e.cleanAmount ?? 0)} % · `}
              {e.activityId
                ? 'Depuis une activité'
                : `Par ${e.createdBy?.username ?? 'compte supprimé'}`}
            </span>
          </td>
          <td className="tabular-nums">
            {e.kind === 'EXPENSE' ? '−' : e.kind === 'INCOME' ? '+' : ''}
            {dollars(e.amount)}
          </td>
          <td className="text-mute">
            {e.kind === 'LAUNDERING' ? 'Sale → propre' : MONEY_LABELS[e.money]}
          </td>
          <td className="w-0">
            {manage && (
              <div className="flex items-center justify-end gap-6">
                {e.pending && (
                  <form action={validateLaundering}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" className={linkClass}>
                      Valider
                    </button>
                  </form>
                )}
                {!e.activityId && <RemoveButton id={e.id} />}
              </div>
            )}
          </td>
        </Removable>
      ))}
    </Table>
  );
}

type PayRow = { id: string; name: string; due: number; paid: number | null };

/** Rémunération d'une semaine : ce que chacun touche, payé ou à payer (ADR 0030). */
function PayWeek({
  title,
  week,
  rows,
  manage,
}: {
  title: string;
  week: Date;
  rows: PayRow[];
  manage: boolean;
}) {
  const unpaid = rows.filter((r) => r.paid === null).reduce((sum, r) => sum + r.due, 0);
  return (
    <Section
      title={title}
      action={
        <span className="text-[0.82rem] text-mute">
          {unpaid > 0 ? `${dollars(unpaid)} à payer` : rows.length ? 'Tout est payé' : ''}
        </span>
      }
    >
      {rows.length === 0 ? (
        <Empty>Aucune rémunération.</Empty>
      ) : (
        <Table head={['Membre', 'Rémunération', '']} minWidth={480}>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row" className="text-left text-ink">
                {r.name}
              </th>
              <td className="tabular-nums">{dollars(r.paid ?? r.due)}</td>
              <td className="w-0 whitespace-nowrap text-right">
                {r.paid !== null ? (
                  <span className="text-xs uppercase tracking-[0.18em] text-ok">Payé</span>
                ) : (
                  manage && (
                    <form action={payMember}>
                      <input type="hidden" name="memberId" value={r.id} />
                      <input type="hidden" name="week" value={week.toISOString()} />
                      <button type="submit" className={linkClass}>
                        Payer
                      </button>
                    </form>
                  )
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Section>
  );
}

async function loadPayWeeks() {
  const prisma = requireDatabase();
  const weeks = [previousWeek(), weekRange()];
  const [pays, paid, members] = await Promise.all([
    Promise.all(weeks.map((w) => weekPay(prisma, w))),
    prisma.memberPay.findMany({
      where: { weekStart: { in: weeks.map((w) => w.start) } },
      select: { memberId: true, weekStart: true, amount: true },
    }),
    prisma.member.findMany({ select: { id: true, rpName: true } }),
  ]);
  const names = new Map(members.map((m) => [m.id, m.rpName]));
  return weeks.map((w, i) => {
    const due = pays[i]!;
    const paidHere = new Map(
      paid
        .filter((p) => p.weekStart.getTime() === w.start.getTime())
        .map((p) => [p.memberId, p.amount]),
    );
    const ids = new Set([
      ...[...due].filter(([, v]) => v > 0).map(([id]) => id),
      ...paidHere.keys(),
    ]);
    const rows: PayRow[] = [...ids]
      .map((id) => ({
        id,
        name: names.get(id) ?? 'Membre supprimé',
        due: due.get(id) ?? 0,
        paid: paidHere.get(id) ?? null,
      }))
      .sort((a, b) => (b.paid ?? b.due) - (a.paid ?? a.due) || a.name.localeCompare(b.name, 'fr'));
    return { start: w.start, rows };
  });
}

export default async function AccountingPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; semaine?: string }>;
}) {
  const account = await requireAccount('accounting.view');
  const manage = can(account, 'accounting.manage');
  const prisma = requireDatabase();
  const week = weekRange();
  const historyStart = weekStart(
    new Date(week.start.getTime() - (HISTORY_WEEKS - 1) * 7 * 86_400_000),
  );

  const [all, recent] = await Promise.all([
    prisma.ledgerEntry.findMany({
      select: { kind: true, money: true, amount: true, cleanAmount: true, pending: true, at: true },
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

  const launderings = recent.filter((e) => e.kind === 'LAUNDERING');

  const views = [
    'resume',
    ...(manage ? ['ajouter'] : []),
    'blanchiment',
    'remuneration',
    'journal',
  ];
  const { vue: asked, semaine } = await searchParams;
  const view = views.find((v) => v === asked) ?? 'resume';
  const payWeeks = view === 'remuneration' ? await loadPayWeeks() : null;
  const recapPast = semaine === 'passee';
  const recapWeek = recapPast ? previousWeek() : week;
  const recap = view === 'resume' ? await weekRecap(prisma, recapWeek) : [];

  return (
    <>
      <PageTitle title="Comptabilité" />

      <SubNav
        clock
        base="/gestion/comptabilite"
        current={view}
        items={[
          { key: 'resume', label: 'Résumé' },
          ...(manage ? [{ key: 'ajouter', label: 'Ajouter' }] : []),
          { key: 'blanchiment', label: 'Blanchiment' },
          { key: 'remuneration', label: 'Rémunération' },
          { key: 'journal', label: 'Journal' },
        ]}
      />

      {view === 'resume' && (
        <>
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

          <Section
            title={`Récapitulatif, semaine du ${formatDay(recapWeek.start)}`}
            action={
              <span className="flex gap-5 text-[0.82rem]">
                {recapPast ? (
                  <Link href="/gestion/comptabilite" className={linkClass}>
                    Cette semaine
                  </Link>
                ) : (
                  <Link href="/gestion/comptabilite?semaine=passee" className={linkClass}>
                    Semaine passée
                  </Link>
                )}
              </span>
            }
          >
            {recap.length === 0 ? (
              <Empty>Aucun membre.</Empty>
            ) : (
              <Table head={['Membre', 'A rapporté', 'À lui payer', 'Quota']} minWidth={640}>
                {recap.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" className="text-left text-ink">
                      {r.name}
                    </th>
                    <td className="tabular-nums">{r.brought > 0 ? dollars(r.brought) : '—'}</td>
                    <td className="whitespace-nowrap tabular-nums">
                      {r.paid !== null ? (
                        <>
                          {dollars(r.paid)}{' '}
                          <span className="ml-1 text-xs uppercase tracking-[0.18em] text-ok">
                            Payé
                          </span>
                        </>
                      ) : r.due > 0 ? (
                        dollars(r.due)
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {r.missed === null ? (
                        <Badge>Pas de quota</Badge>
                      ) : r.missed.length === 0 ? (
                        <Badge tone="ok">Fait</Badge>
                      ) : (
                        <>
                          <Badge tone="urgent">Pas fait</Badge>
                          <span className="block text-xs text-mute">
                            {r.missed.map((q) => `${q.label} ${q.done}/${q.target}`).join(' · ')}
                          </span>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
        </>
      )}

      {payWeeks && (
        <>
          <PayWeek
            title={`Semaine passée, du ${formatDay(payWeeks[0]!.start)}`}
            week={payWeeks[0]!.start}
            rows={payWeeks[0]!.rows}
            manage={manage}
          />
          <PayWeek
            title={`Cette semaine, du ${formatDay(payWeeks[1]!.start)}`}
            week={payWeeks[1]!.start}
            rows={payWeeks[1]!.rows}
            manage={manage}
          />
        </>
      )}

      {view === 'journal' && (
        <Section title="Journal des 8 dernières semaines">
          {recent.length === 0 ? (
            <Empty>
              Aucune écriture. Les gains déclarés dans Activités apparaîtront ici tout seuls.
            </Empty>
          ) : (
            <EntryTable entries={recent} manage={manage} />
          )}
        </Section>
      )}

      {view === 'ajouter' && (
        <Section title="Entrée ou dépense">
          <ActionForm
            action={addLedgerEntry}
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
                <DateTimeField name="at" required defaultValue={toParisInput(new Date())} />
              </Field>
            </div>
          </ActionForm>
        </Section>
      )}

      {view === 'blanchiment' && (
        <>
          {manage && (
            <Section title="Ajouter un blanchiment">
              <ActionForm
                action={addLaundering}
                submit="Ajouter le blanchiment"
                success="Blanchiment ajouté."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <LaunderingFields />
                  <Field label="Où / avec qui">
                    <input
                      name="label"
                      maxLength={120}
                      placeholder="Facultatif"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Quand">
                    <DateTimeField name="at" required defaultValue={toParisInput(new Date())} />
                  </Field>
                  <label className="flex h-11 w-fit cursor-pointer items-center gap-3 text-sm text-ink">
                    <input
                      name="received"
                      type="checkbox"
                      className="size-[1.125rem] accent-accent"
                    />
                    Déjà reçu
                  </label>
                </div>
              </ActionForm>
            </Section>
          )}
          <Section title="Blanchiments des 8 dernières semaines">
            {launderings.length === 0 ? (
              <Empty>Aucun blanchiment.</Empty>
            ) : (
              <EntryTable entries={launderings} manage={manage} />
            )}
          </Section>
        </>
      )}
    </>
  );
}
