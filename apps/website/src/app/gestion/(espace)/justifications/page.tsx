import type { Metadata } from 'next';
import { reviewGap } from '@/app/gestion/justification-actions';
import { Badge, Empty, Help, Stat, StatGrid, Table } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { count, RULE_LABELS } from '@/config/management-labels';
import { requireAccount, requireDatabase } from '@/server/session';
import { readTolerance } from '@/server/settings';
import { balances, openGaps } from '@/server/stock';
import { formatDateTime, formatDay, weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Justifications' };

const actionButton =
  'h-9 rounded-[10px] px-3 text-xs transition-[background-color,scale] duration-150 active:scale-[0.96]';

export default async function JustificationsPage() {
  await requireAccount('justifications.manage');
  const prisma = requireDatabase();
  const week = weekRange();
  const [gaps, weekRows, tolerance, members, items] = await Promise.all([
    openGaps(prisma),
    balances(prisma, { from: week.start, to: week.end }),
    readTolerance(prisma),
    prisma.member.findMany({ select: { id: true, rpName: true } }),
    prisma.item.findMany({ select: { id: true, name: true, rule: true } }),
  ]);
  const memberName = new Map(members.map((m) => [m.id, m.rpName]));
  const item = new Map(items.map((i) => [i.id, i]));
  const open = gaps.filter((g) => g.open > tolerance).sort((a, b) => b.open - a.open);

  // Rapprochement de la semaine, par objet.
  const byItem = new Map<
    string,
    { out: number; produced: number; back: number; declared: number }
  >();
  for (const r of weekRows) {
    const t = byItem.get(r.itemId) ?? { out: 0, produced: 0, back: 0, declared: 0 };
    t.out += r.withdrawn;
    t.produced += r.produced;
    t.back += r.deposited;
    t.declared += r.declared;
    byItem.set(r.itemId, t);
  }
  const weekTotal = [...byItem.values()].reduce(
    (s, t) => ({
      out: s.out + t.out,
      missing: s.missing + Math.max(0, t.out + t.produced - t.back - t.declared),
    }),
    { out: 0, missing: 0 },
  );

  return (
    <>
      <PageHero photos={[managementBanners.bureau]} title="Justifications">
        Ce qui est sorti des entrepôts et n’est ni revenu ni expliqué par une déclaration.
      </PageHero>

      <StatGrid>
        <Stat label="Écarts ouverts" value={open.length} tone={open.length ? 'bad' : 'good'} />
        <Stat label="Explications demandées" value={open.filter((g) => g.askedAt).length} />
        <Stat
          label="Sorti cette semaine"
          value={count(weekTotal.out)}
          note={`Depuis le ${formatDay(week.start)}`}
        />
        <Stat
          label="Non expliqué (semaine)"
          value={count(weekTotal.missing)}
          tone={weekTotal.missing ? 'bad' : undefined}
        />
      </StatGrid>

      <Section
        title="Écarts à traiter"
        action={tolerance > 0 ? <Badge>Tolérance : {tolerance}</Badge> : undefined}
      >
        <Help>
          En main = retiré + produit − reposé − sorti déclaré. « Valider » solde l’écart (perte
          acceptée, oubli réglé). « Demander » le marque en attente d’explication ; le membre le
          voit dans son espace. Ne rien faire le laisse ouvert.
        </Help>
        {open.length === 0 ? (
          <Empty>Aucun écart au-delà de la tolérance. Tout est expliqué.</Empty>
        ) : (
          <Table
            head={['Membre', 'Objet', 'Retiré', 'Produit', 'Reposé', 'Déclaré', 'Ouvert', '']}
            minWidth={860}
          >
            {open.map((g) => {
              const it = item.get(g.itemId);
              return (
                <tr key={`${g.memberId}:${g.itemId}`}>
                  <th scope="row" className="text-left font-normal text-ivoire">
                    {memberName.get(g.memberId) ?? '—'}
                  </th>
                  <td>
                    {it?.name}
                    {it && (
                      <span className="block text-xs text-ivoire/40">{RULE_LABELS[it.rule]}</span>
                    )}
                  </td>
                  <td className="tabular-nums">{count(g.withdrawn)}</td>
                  <td className="tabular-nums">{count(g.produced)}</td>
                  <td className="tabular-nums">{count(g.deposited)}</td>
                  <td className="tabular-nums">{count(g.declared)}</td>
                  <td className="font-medium tabular-nums text-red-300">
                    {count(g.open)}
                    {g.askedAt && (
                      <span className="block text-xs font-normal text-amber-200/80">
                        Demandé le {formatDateTime(g.askedAt)}
                      </span>
                    )}
                  </td>
                  <td>
                    <form action={reviewGap} className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="memberId" value={g.memberId} />
                      <input type="hidden" name="itemId" value={g.itemId} />
                      <input
                        name="note"
                        maxLength={300}
                        placeholder="Note"
                        aria-label="Note"
                        className={`${inputClass} h-9 w-32`}
                      />
                      <button
                        type="submit"
                        name="status"
                        value="VALIDATED"
                        className={`${actionButton} bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20`}
                      >
                        Valider
                      </button>
                      {!g.askedAt && (
                        <button
                          type="submit"
                          name="status"
                          value="EXPLAIN"
                          className={`${actionButton} text-amber-200 hover:bg-amber-300/10`}
                        >
                          Demander
                        </button>
                      )}
                    </form>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>

      <Section title="Rapprochement de la semaine">
        {byItem.size === 0 ? (
          <Empty>Rien n’est sorti cette semaine.</Empty>
        ) : (
          <Table head={['Objet', 'Sorti', 'Produit', 'Reposé', 'Justifié', 'Non expliqué']}>
            {[...byItem.entries()].map(([itemId, t]) => {
              const missing = t.out + t.produced - t.back - t.declared;
              return (
                <tr key={itemId}>
                  <th scope="row" className="text-left font-normal text-ivoire">
                    {item.get(itemId)?.name}
                  </th>
                  <td className="tabular-nums">{count(t.out)}</td>
                  <td className="tabular-nums">{count(t.produced)}</td>
                  <td className="tabular-nums">{count(t.back)}</td>
                  <td className="tabular-nums">{count(t.declared)}</td>
                  <td
                    className={
                      missing > 0 ? 'tabular-nums text-red-300' : 'tabular-nums text-emerald-300/80'
                    }
                  >
                    {count(missing)}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>
    </>
  );
}
