import type { Metadata } from 'next';
import { deleteActivity } from '@/app/gestion/activity-actions';
import { ActivityForm } from '@/components/gestion/ActivityForm';
import { Badge, Empty, Stat, StatGrid } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { ACTIVITY_LABELS, count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, hoursFromNow, toParisInput, weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Activités' };

type Kind = keyof typeof ACTIVITY_LABELS;

export default async function ActivitiesPage() {
  const account = await requireAccount();
  const prisma = requireDatabase();
  const week = weekRange();
  const kinds = (Object.keys(ACTIVITY_LABELS) as Kind[]).filter((k) =>
    k === 'TRANSACTION' ? can(account, 'transactions.declare') : can(account, 'activities.declare'),
  );
  const canModerate = can(account, 'justifications.manage');

  const [members, items, recent, activities, weekByKind] = await Promise.all([
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true },
    }),
    prisma.item.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    prisma.movement.findMany({
      where: {
        kind: 'WITHDRAW',
        memberId: { not: null },
        at: { gte: hoursFromNow(-2) },
      },
      orderBy: { at: 'desc' },
      take: 40,
      include: { item: { select: { name: true } } },
    }),
    prisma.activity.findMany({
      orderBy: { at: 'desc' },
      take: 40,
      include: {
        participants: { include: { member: { select: { rpName: true } } } },
        lines: {
          include: { item: { select: { name: true } }, member: { select: { rpName: true } } },
        },
        createdBy: { select: { username: true } },
      },
    }),
    prisma.activity.groupBy({
      by: ['kind'],
      where: { at: { gte: week.start, lt: week.end } },
      _count: true,
      _sum: { amount: true },
    }),
  ]);
  const weekCount = (k: Kind) => weekByKind.find((g) => g.kind === k)?._count ?? 0;
  const weekGain = weekByKind.reduce(
    (sum, g) => sum + (g.kind === 'TRANSACTION' ? 0 : (g._sum.amount ?? 0)),
    0,
  );

  return (
    <>
      <PageHero photos={[managementBanners.hall]} title="Activités">
        Ventes, transacs, labos, récoltes, actions et braquages : déclarés ici, une seule fois, pour
        tout le groupe.
      </PageHero>

      <StatGrid>
        <Stat label="Ventes PNJ" value={weekCount('NPC_SALE')} note="Cette semaine" />
        <Stat label="Labos" value={weekCount('LAB')} note="Cette semaine" />
        <Stat
          label="Actions et braquages"
          value={weekCount('ACTION') + weekCount('HEIST')}
          note="Cette semaine"
        />
        <Stat label="Gains déclarés" value={dollars(weekGain)} note="Hors transacs" />
      </StatGrid>

      {/* Deux colonnes : la liste à gauche, le formulaire à droite
          (au-dessus de la liste sur mobile). */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="lg:order-2">
          <Section title="Déclarer">
            <ActivityForm
              kinds={kinds}
              members={members.map((m) => ({ id: m.id, name: m.rpName }))}
              items={items}
              now={toParisInput(new Date())}
              recent={recent.flatMap((w) =>
                w.memberId
                  ? [
                      {
                        id: w.id,
                        memberId: w.memberId,
                        memberName: w.actorName,
                        itemId: w.itemId,
                        itemName: w.item.name,
                        quantity: w.quantity,
                        at: formatDateTime(w.at).slice(-5),
                      },
                    ]
                  : [],
              )}
            />
          </Section>
        </div>
        <div className="min-w-0 lg:order-1">
          <Section title="Dernières déclarations">
            {activities.length === 0 ? (
              <Empty>Aucune activité déclarée pour l’instant.</Empty>
            ) : (
              <ul className="flex flex-col gap-2">
                {activities.map((a) => (
                  <li
                    key={a.id}
                    className="rounded-[14px] bg-noir/40 p-4 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge tone="gold">{ACTIVITY_LABELS[a.kind]}</Badge>
                      {a.label && <span className="text-ivoire">{a.label}</span>}
                      <span className="text-xs tabular-nums text-ivoire/45">
                        {formatDateTime(a.at)}
                      </span>
                      {a.amount > 0 && (
                        <span className="ml-auto font-display text-xl tabular-nums text-or">
                          {dollars(a.amount)}
                        </span>
                      )}
                    </div>
                    {a.participants.length > 0 && (
                      <p className="mt-2 text-sm text-ivoire/65">
                        {a.participants.map((p) => p.member.rpName).join(', ')}
                      </p>
                    )}
                    {a.lines.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ivoire/55">
                        {a.lines.map((l) => (
                          <li key={l.id}>
                            <span
                              className={l.produced ? 'text-emerald-300/80' : 'text-red-300/80'}
                            >
                              {l.produced ? '+' : '−'}
                              {count(l.quantity)}
                            </span>{' '}
                            {l.item.name}
                            {l.member && (
                              <span className="text-ivoire/40"> ({l.member.rpName})</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {a.note && <p className="mt-2 text-sm italic text-ivoire/45">{a.note}</p>}
                    <div className="mt-2 flex items-center gap-3 text-xs text-ivoire/35">
                      <span>Déclaré par {a.createdBy?.username ?? 'compte supprimé'}</span>
                      {(a.createdById === account.id || canModerate) && (
                        <form action={deleteActivity} className="ml-auto">
                          <input type="hidden" name="id" value={a.id} />
                          <button type="submit" className={dangerButtonClass}>
                            Supprimer
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
