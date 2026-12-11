import type { Metadata } from 'next';
import { createEvent, deleteEvent } from '@/app/gestion/agenda-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Empty, Field, Help, Select } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass, textareaClass } from '@/components/gestion/styles';
import { nextOccurrence, REMINDER_CHOICES } from '@/server/agenda';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, hoursFromNow, toParisInput } from '@/server/week';

export const metadata: Metadata = { title: 'Agenda' };

export default async function AgendaPage() {
  const account = await requireAccount();
  const familyAllowed = can(account, 'agenda.family');
  const now = new Date();
  // Les événements perso des autres ne sont jamais lus.
  const events = await requireDatabase().event.findMany({
    where: { OR: [{ scope: 'FAMILY' }, { ownerId: account.id }] },
    include: { owner: { select: { username: true } } },
  });
  const upcoming = events
    .map((e) => ({ ...e, next: nextOccurrence(e.startsAt, e.repeatWeekly, now) }))
    .filter((e): e is typeof e & { next: Date } => e.next !== null)
    .sort((a, b) => a.next.getTime() - b.next.getTime());
  const reminderLabel = (minutes: number) =>
    REMINDER_CHOICES.find((c) => c.value === minutes)?.label ?? `${minutes} min avant`;

  return (
    <>
      <PageHero title="Agenda">
        Rendez-vous perso ou de famille, avec un rappel avant l’heure.
      </PageHero>

      <Section
        title="À venir"
        action={<span className="text-xs tabular-nums text-mute">{upcoming.length}</span>}
      >
        {upcoming.length === 0 ? (
          <Empty>Rien de prévu.</Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {upcoming.map((e) => (
              <li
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
                </div>
                {(e.ownerId === account.id || (e.scope === 'FAMILY' && familyAllowed)) && (
                  <form action={deleteEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" className={dangerButtonClass}>
                      Supprimer
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Nouvel événement">
        <Help>
          Perso : visible de toi seul, rappel dans ton salon Discord. Famille : visible de tous,
          rappel avec la mention de la famille et la description. Les rappels partiront quand le bot
          sera connecté.
        </Help>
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
              <input
                name="startsAt"
                type="datetime-local"
                required
                defaultValue={toParisInput(hoursFromNow(1))}
                className={inputClass}
              />
            </Field>
            <Field label="Pour">
              <Select
                name="scope"
                options={[
                  { value: 'PERSONAL', label: 'Moi (perso)' },
                  ...(familyAllowed ? [{ value: 'FAMILY', label: 'Toute la famille' }] : []),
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
            <label className="flex h-11 cursor-pointer items-center gap-3 self-end text-sm text-ink">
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
