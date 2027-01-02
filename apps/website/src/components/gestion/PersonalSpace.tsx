import { NoteForButton } from './NotingFor';
import { AvatarUpload } from './AvatarUpload';
import Image from 'next/image';
import { addWarning, removeWarning } from '@/app/gestion/member-actions';
import { count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { missedQuotas, QUOTAS, scores } from '@/server/quotas';
import { weekPay } from '@/server/pay';
import type { CurrentAccount } from '@/server/session';
import { requireDatabase } from '@/server/session';
import { formatDateTime, formatDay, previousWeek, weekRange } from '@/server/week';
import { memberTimeline } from '@/utils/member-timeline';
import { Absences } from './Absences';
import { ActionForm } from './ActionForm';
import { Badge, Empty, Field, Stat, StatRow } from './bits';
import { PageTitle } from './PageClock';
import { PageHero } from './PageHero';
import { Section } from './Panel';
import { PrivateNotes } from './PrivateNotes';
import { WeekActions } from './WeekActions';
import { cn } from '@/utils/cn';
import { STATUS_LABELS, textareaClass } from './styles';
import { imageUrl } from '@/utils/image-url';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

const dayMonthYear = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris' });
const timeOnly = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});
const formatDateTimeYear = (at: Date) => `${dayMonthYear.format(at)} ${timeOnly.format(at)}`;

/** Avatar rond : photo du membre, sinon son initiale. */
export function Avatar({
  name,
  avatarId,
  size = 40,
}: {
  name: string;
  avatarId: string | null;
  size?: number;
}) {
  if (avatarId)
    return (
      <Image
        src={imageUrl(avatarId)}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
        style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
      />
    );
  return (
    <span
      aria-hidden
      style={{
        width: `${size / 16}rem`,
        height: `${size / 16}rem`,
        fontSize: `${(size * 0.42) / 16}rem`,
      }}
      className="grid shrink-0 place-items-center rounded-full bg-line/50 font-didone uppercase text-accent"
    >
      {name.charAt(0)}
    </span>
  );
}

/** Espace perso d'un membre : visible par lui-même et par les comptes autorisés. */
/** Rémunération d'une semaine (ADR 0030) : payée, à payer ou rien. */
function PayState({ due, paid }: { due: number; paid: number | null }) {
  if (paid !== null) return <span className="text-ok">{dollars(paid)} payé</span>;
  return <>{dollars(due)}</>;
}

export async function PersonalSpace({
  memberId,
  viewer,
}: {
  memberId: string;
  viewer: CurrentAccount;
}) {
  const prisma = requireDatabase();
  const week = weekRange();
  const lastWeek = previousWeek();
  // jamais sur son propre espace : un chef n'y lit pas ce que les autres ont noté sur lui
  const showNotes = viewer.memberId !== memberId && can(viewer, 'notes.private');
  const [member, weekScores, payNow, payLast, paid, privateNotes] = await Promise.all([
    prisma.member.findUnique({
      where: { id: memberId },
      include: {
        grade: true,
        account: { select: { id: true } },
        absences: { orderBy: { startsOn: 'asc' } },
        changes: true,
        warnings: {
          orderBy: { createdAt: 'desc' },
          include: { createdBy: { select: { username: true } } },
        },
      },
    }),
    scores(prisma, week),
    weekPay(prisma, week),
    weekPay(prisma, lastWeek),
    prisma.memberPay.findMany({
      where: { memberId, weekStart: { in: [week.start, lastWeek.start] } },
      select: { weekStart: true, amount: true },
    }),
    showNotes
      ? prisma.privateNote.findMany({ where: { memberId }, orderBy: { createdAt: 'desc' } })
      : [],
  ]);
  if (!member) return <Empty>Ce membre n’existe plus.</Empty>;

  const own = viewer.memberId === member.id;
  const score = weekScores.get(member.id) ?? {
    labs: 0,
    harvest: 0,
    drugSales: 0,
    actions: 0,
    heists: 0,
    gains: 0,
  };
  const missed = missedQuotas(score, member.grade);
  const paidFor = (w: { start: Date }) =>
    paid.find((p) => p.weekStart.getTime() === w.start.getTime())?.amount ?? null;
  const manageWarnings = can(viewer, 'warnings.manage');
  const timeline = memberTimeline(member, formatDay);

  return (
    <>
      {/* Mon espace : pas d'en-tête, l'heure est dans le cadre Profil ; la fiche d'un autre membre
          garde son nom en titre. */}
      {own ? (
        <PageTitle title="Mon espace" />
      ) : (
        <PageHero title={member.rpName} showTitle>
          {member.grade?.name ?? 'Sans grade'} · {STATUS_LABELS[member.status]} · arrivé le{' '}
          {formatDay(member.joinedAt)}
          {viewer.isOwner && member.status !== 'LEFT' && (
            <span className="mt-3 block">
              <NoteForButton memberId={member.id} name={member.rpName} />
            </span>
          )}
        </PageHero>
      )}

      <Section title="Profil" clock={own}>
        {own || can(viewer, 'members.edit') ? (
          <AvatarUpload
            memberId={member.id}
            size={96}
            avatar={<Avatar name={member.rpName} avatarId={member.avatarId} size={96} />}
          />
        ) : (
          <Avatar name={member.rpName} avatarId={member.avatarId} size={96} />
        )}
      </Section>

      <WeekActions
        memberId={member.id}
        accountId={member.account?.id ?? null}
        viewer={viewer}
        own={own}
        summary={
          <>
            <StatRow className="mb-2">
              {QUOTAS.map((q) => {
                const target = member.grade?.[q.field] ?? 0;
                return (
                  <Stat
                    key={q.key}
                    label={q.label}
                    value={
                      target ? `${count(score[q.key])} / ${count(target)}` : count(score[q.key])
                    }
                    tone={target ? (score[q.key] >= target ? 'good' : 'bad') : undefined}
                    note={target ? 'Quota de la semaine' : 'Pas de quota'}
                  />
                );
              })}
            </StatRow>
            {missed.length === 0 &&
              member.grade &&
              QUOTAS.some((q) => (member.grade?.[q.field] ?? 0) > 0) && (
                <p className="text-sm text-ok">Quotas de la semaine atteints.</p>
              )}
            <p className="text-sm text-mute">
              Gains de la semaine : {dollars(score.gains)} · braquages : {score.heists}
            </p>
            <p className="text-sm text-mute">
              Rémunération de la semaine :{' '}
              <PayState due={payNow.get(member.id) ?? 0} paid={paidFor(week)} /> · semaine passée :{' '}
              <PayState due={payLast.get(member.id) ?? 0} paid={paidFor(lastWeek)} />
            </p>
          </>
        }
      />

      <Absences
        memberId={member.id}
        absences={member.absences}
        own={own}
        manager={can(viewer, 'members.edit')}
      />

      <Section
        title="Avertissements"
        action={
          <Badge tone={member.warnings.length ? 'urgent' : 'neutral'}>
            {member.warnings.length}
          </Badge>
        }
      >
        {member.warnings.length === 0 ? (
          <div className="mb-5">
            <Empty>Aucun avertissement.</Empty>
          </div>
        ) : (
          <ul className="mb-6 flex flex-col gap-2">
            {member.warnings.map((w) => (
              <Removable
                action={removeWarning}
                key={w.id}
                className="flex flex-wrap items-center gap-3 bg-ground/40 p-3 border border-line"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{w.reason}</p>
                  <p className="text-xs text-mute">
                    {formatDateTime(w.createdAt)} ·{' '}
                    {w.automatic
                      ? 'automatique'
                      : `par ${w.createdBy?.username ?? 'compte supprimé'}`}
                  </p>
                </div>
                {manageWarnings && <RemoveButton id={w.id} label="Enlever" />}
              </Removable>
            ))}
          </ul>
        )}
        {manageWarnings && (
          <ActionForm
            action={addWarning}
            submit="Ajouter l’avertissement"
            success="Avertissement ajouté."
            variant="ghost"
            inline
          >
            <input type="hidden" name="memberId" value={member.id} />
            <Field label="Motif">
              <textarea
                name="reason"
                required
                maxLength={500}
                rows={1}
                className={cn(textareaClass, 'min-h-11 [field-sizing:content]')}
              />
            </Field>
          </ActionForm>
        )}
      </Section>

      {showNotes && (
        <Section title="Notes privées">
          <PrivateNotes target="member" targetId={member.id} notes={privateNotes} />
        </Section>
      )}

      <Section title="Historique" action={<span className="tabular-nums">{timeline.length}</span>}>
        <ol className="flex max-h-[28rem] flex-col overflow-y-auto pr-2">
          {timeline.map((t) => (
            <li
              key={t.key}
              className="grid gap-x-5 gap-y-1 border-b border-line py-3 text-sm last:border-0 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <time dateTime={t.at.toISOString()} className="tabular-nums text-mute">
                {t.dayOnly ? dayMonthYear.format(t.at) : formatDateTimeYear(t.at)}
              </time>
              <span className={cn('text-pretty', t.tone === 'bad' ? 'text-danger' : 'text-ink')}>
                {t.text}
              </span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
