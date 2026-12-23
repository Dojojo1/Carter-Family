import { deleteActivity } from '@/app/gestion/activity-actions';
import { ACTIVITY_LABELS, count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import type { CurrentAccount } from '@/server/session';
import { requireDatabase } from '@/server/session';
import { formatDateTime, weekRange } from '@/server/week';
import type { ReactNode } from 'react';
import { Empty } from './bits';
import { Section } from './Panel';
import { Removable, RemoveButton } from './Removable';

/**
 * « Ma semaine » : en haut le résumé (compteurs, gains, rémunération), dessous les actions de la
 * semaine d'un membre : celles où il est compté, et celles notées sans
 * participant par son compte. Une erreur s'y supprime (son auteur, ou un grade qui écrit en
 * comptabilité).
 */
export async function WeekActions({
  memberId,
  accountId,
  viewer,
  own,
  summary,
}: {
  memberId: string;
  accountId: string | null;
  viewer: CurrentAccount;
  own: boolean;
  /** Compteurs, gains et rémunération, en tête du cadre. */
  summary?: ReactNode;
}) {
  const week = weekRange();
  const actions = await requireDatabase().activity.findMany({
    where: {
      at: { gte: week.start, lt: week.end },
      OR: [
        { participants: { some: { memberId } } },
        ...(accountId ? [{ createdById: accountId, participants: { none: {} } }] : []),
      ],
    },
    orderBy: { at: 'desc' },
    include: {
      participants: { include: { member: { select: { rpName: true } } } },
      lines: { include: { item: { select: { name: true } } } },
      createdBy: { select: { username: true, member: { select: { id: true, rpName: true } } } },
    },
  });
  const canModerate = can(viewer, 'accounting.manage');

  return (
    <Section title={own ? 'Ma semaine' : 'Sa semaine'}>
      {summary && <div className="mb-6 flex flex-col gap-2">{summary}</div>}
      <h3 className="flex items-baseline justify-between border-b border-line pb-2 font-didone text-[1.3rem]">
        {own ? 'Mes actions' : 'Ses actions'}
        <span className="font-gestion text-xs tabular-nums text-mute">{actions.length}</span>
      </h3>
      {actions.length === 0 ? (
        <div className="pt-3">
          <Empty>Rien de noté cette semaine.</Empty>
        </div>
      ) : (
        <ul>
          {actions.map((a) => {
            // en tête, le membre qui a fait l'action : celui qui l'a notée s'il en fait partie,
            // sinon le premier compté (action notée pour lui par un propriétaire)
            const lead =
              a.participants.find((p) => p.memberId === a.createdBy?.member?.id) ??
              a.participants[0];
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
                className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b border-line py-4 last:border-b-0"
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
                  {(a.createdById === viewer.id || canModerate) && <RemoveButton id={a.id} />}
                </div>
              </Removable>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
