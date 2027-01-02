import type { Metadata } from 'next';
import { answerEvent, createEvent, deleteEvent } from '@/app/gestion/agenda-actions';
import { DateTimeField } from '@/components/gestion/DateTimeField';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Empty, Field, Select } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass, textareaClass } from '@/components/gestion/styles';
import { EVENT_ANSWER_LABELS } from '@/config/management-labels';
import { cn } from '@/utils/cn';
import { nextOccurrence, REMINDER_CHOICES } from '@/server/agenda';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, hoursFromNow, toParisInput } from '@/server/week';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

export const metadata: Metadata = { title: 'Agenda' };

export default async function AgendaPage() {
  const account = await requireAccount();
  const familyAllowed = can(account, 'agenda.family');
  const now = new Date();
  // Les événements perso des autres ne sont jamais lus.
  const events = await requireDatabase().event.findMany({
    where: { OR: [{ scope: 'FAMILY' }, { ownerId: account.id }] },
    include: {
      owner: { select: { username: true } },
      replies: {
        where: { occurrence: { gte: now } },
        select: {
          memberId: true,
          occurrence: true,
          answer: true,
          member: { select: { rpName: true } },
        },
        orderBy: { member: { rpName: 'asc' } },
      },
    },
  });
  const upcoming = events
    .map((e) => ({ ...e, next: nextOccurrence(e.startsAt, e.repeatWeekly, now) }))
    .filter((e): e is typeof e & { next: Date } => e.next !== null)
    .sort((a, b) => a.next.getTime() - b.next.getTime());
  const reminderLabel = (minutes: number) =>
    REMINDER_CHOICES.find((c) => c.value === minutes)?.label ?? `${minutes} min avant`;

  return (
    <>
      <PageTitle title="Agenda" />

      <Section
        clock
        title="À venir"
        action={<span className="text-xs tabular-nums text-mute">{upcoming.length}</span>}
      >
        {upcoming.length === 0 ? (
          <Empty>Rien de prévu.</Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {upcoming.map((e) => (
              <Removable
                action={deleteEvent}
                key={e.id}
                className="flex flex-wrap items-start gap-4 bg-ground/40 p-4 border border-line"
              >
                <div className="w-28 shrink-0 font-didone text-lg tabular-nums text-accent">
                  {formatDateTime(e.next)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-ink">
                    {e.title}
                    <Badge tone={e.scope === 'FAMILY' ? 'gold' : 'neutral'}>
                      {e.scope === 'FAMILY' ? 'Famille' : 'Perso'}
                    </Badge>
                    {e.repeatWeekly && <Badge>Chaque semaine</Badge>}
                  </p>
                  {e.description && (
                    <p className="mt-1 text-pretty text-sm text-mute">{e.description}</p>
                  )}
                  <p className="mt-1 text-xs text-mute">
                    {reminderLabel(e.remindMinutes)} · par {e.owner.username}
                  </p>
                  {e.scope === 'FAMILY' && (
                    <Replies
                      eventId={e.id}
                      occurrence={e.next}
                      replies={e.replies.filter((r) => r.occurrence.getTime() === e.next.getTime())}
                      memberId={account.memberId}
                    />
                  )}
                </div>
                {(e.ownerId === account.id || (e.scope === 'FAMILY' && familyAllowed)) && (
                  <RemoveButton id={e.id} />
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Nouvel événement">
        <ActionForm action={createEvent} submit="Ajouter" success="Événement ajouté.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Titre" className="lg:col-span-2">
              <input
                name="title"
                required
                maxLength={100}
                placeholder="Event Obsyde"
                className={inputClass}
              />
            </Field>
            <Field label="Quand">
              <DateTimeField
                name="startsAt"
                required
                defaultValue={toParisInput(hoursFromNow(1))}
              />
            </Field>
            <Field label="Pour">
              <Select
                name="scope"
                defaultValue={familyAllowed ? 'FAMILY' : 'PERSONAL'}
                options={[
                  ...(familyAllowed ? [{ value: 'FAMILY', label: 'Toute la famille' }] : []),
                  { value: 'PERSONAL', label: 'Moi (perso)' },
                ]}
              />
            </Field>
            <Field label="Rappel">
              <Select
                name="remindMinutes"
                defaultValue="60"
                options={REMINDER_CHOICES.map((c) => ({ value: String(c.value), label: c.label }))}
              />
            </Field>
            <label className="flex h-11 w-fit cursor-pointer items-center gap-3 self-end text-sm text-ink">
              <input
                name="repeatWeekly"
                type="checkbox"
                className="size-[1.125rem] accent-accent"
              />
              Répéter chaque semaine
            </label>
            <Field label="Description" className="sm:col-span-2 lg:col-span-4">
              <textarea name="description" rows={2} maxLength={1000} className={textareaClass} />
            </Field>
          </div>
        </ActionForm>
      </Section>
    </>
  );
}

type Answer = keyof typeof EVENT_ANSWER_LABELS;
const ANSWERS = Object.keys(EVENT_ANSWER_LABELS) as Answer[];

/** Qui vient à cette séance, et les boutons pour répondre soi-même (ADR 0040). */
function Replies({
  eventId,
  occurrence,
  replies,
  memberId,
}: {
  eventId: string;
  occurrence: Date;
  replies: { memberId: string; answer: Answer; member: { rpName: string } }[];
  memberId: string | null;
}) {
  const mine = replies.find((r) => r.memberId === memberId)?.answer;
  return (
    <div className="mt-3 flex flex-col gap-2">
      {memberId && (
        <form action={answerEvent} className="flex flex-wrap gap-2">
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="occurrence" value={occurrence.toISOString()} />
          {ANSWERS.map((answer) => (
            <button
              key={answer}
              type="submit"
              name="answer"
              value={answer}
              aria-pressed={mine === answer}
              className={cn(
                'h-10 rounded-full border px-4 text-[0.8rem] transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97]',
                mine === answer
                  ? 'border-ink bg-white/10 text-ink'
                  : 'border-line text-mute hover:border-mute hover:text-ink',
              )}
            >
              {EVENT_ANSWER_LABELS[answer]}
            </button>
          ))}
        </form>
      )}
      {replies.length === 0 ? (
        <p className="text-xs text-mute">Personne n’a encore répondu.</p>
      ) : (
        <dl className="flex flex-col gap-1 text-xs text-mute">
          {ANSWERS.map((answer) => {
            const names = replies.filter((r) => r.answer === answer).map((r) => r.member.rpName);
            return (
              names.length > 0 && (
                <div key={answer} className="flex gap-2">
                  <dt className="shrink-0 tabular-nums">
                    {EVENT_ANSWER_LABELS[answer]} ({names.length}) :
                  </dt>
                  <dd className="text-ink">{names.join(', ')}</dd>
                </div>
              )
            );
          })}
        </dl>
      )}
    </div>
  );
}
