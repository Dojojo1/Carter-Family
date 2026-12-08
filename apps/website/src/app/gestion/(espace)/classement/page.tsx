import type { Metadata } from 'next';
import Link from 'next/link';
import { saveQuotas } from '@/app/gestion/quota-actions';
import { Empty, Help, Table } from '@/components/gestion/bits';
import { Submit } from '@/components/gestion/forms';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { missedQuotas, QUOTAS, scores } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay, previousWeek, weekRange } from '@/server/week';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Classement' };

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ semaine?: string }>;
}) {
  const account = await requireAccount();
  const past = (await searchParams).semaine === 'passee';
  const week = past ? previousWeek() : weekRange();
  const prisma = requireDatabase();
  const [weekScores, members, grades] = await Promise.all([
    scores(prisma, week),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      select: { id: true, rpName: true, grade: true },
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' } }),
  ]);
  const rows = members
    .map((m) => ({
      member: m,
      score: weekScores.get(m.id) ?? {
        labs: 0,
        harvest: 0,
        drugSales: 0,
        actions: 0,
        heists: 0,
        gains: 0,
      },
    }))
    .sort((a, b) => b.score.gains - a.score.gains || b.score.labs - a.score.labs);
  const manageQuotas = can(account, 'permissions.manage');

  return (
    <>
      <PageHero photos={[managementBanners.hall]} title="Classement">
        Qui a fait quoi cette semaine, et où chacun en est de ses quotas. Remise à zéro le dimanche
        à minuit.
      </PageHero>

      <div className="flex gap-2">
        {[
          { href: '/gestion/classement', label: 'Cette semaine', active: !past },
          { href: '/gestion/classement?semaine=passee', label: 'Semaine passée', active: past },
        ].map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? 'page' : undefined}
            className={cn(
              'flex h-10 items-center rounded-full px-4 text-sm transition-[background-color,color] duration-150',
              tab.active
                ? 'bg-[#3a1016]/80 text-ivoire shadow-[inset_0_0_0_1px_rgba(184,154,86,0.45)]'
                : 'text-ivoire/60 hover:text-ivoire',
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Section title={`Semaine du ${formatDay(week.start)}`}>
        {rows.length === 0 ? (
          <Empty>Aucun membre enregistré.</Empty>
        ) : (
          <Table
            head={['#', 'Membre', ...QUOTAS.map((q) => q.label), 'Braquages', 'Gains']}
            minWidth={820}
          >
            {rows.map(({ member, score }, i) => {
              const missed = new Set(missedQuotas(score, member.grade).map((q) => q.key));
              return (
                <tr key={member.id}>
                  <td className="w-10 tabular-nums text-ivoire/40">{i + 1}</td>
                  <th scope="row" className="text-left font-normal">
                    <span className="text-ivoire">{member.rpName}</span>
                    <span className="block text-xs text-ivoire/40">
                      {member.grade?.name ?? 'Sans grade'}
                    </span>
                  </th>
                  {QUOTAS.map((q) => {
                    const target = member.grade?.[q.field] ?? 0;
                    return (
                      <td key={q.key} className="tabular-nums">
                        <span
                          className={
                            missed.has(q.key) ? 'text-red-300' : target ? 'text-emerald-300/90' : ''
                          }
                        >
                          {count(score[q.key])}
                        </span>
                        {target > 0 && <span className="text-ivoire/35"> / {count(target)}</span>}
                      </td>
                    );
                  })}
                  <td className="tabular-nums">{count(score.heists)}</td>
                  <td className="tabular-nums text-or">{dollars(score.gains)}</td>
                </tr>
              );
            })}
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
                    <th scope="row" className="text-left font-normal text-ivoire">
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
