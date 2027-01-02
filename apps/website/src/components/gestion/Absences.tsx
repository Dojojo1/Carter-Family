import { addAbsence, endAbsence, removeAbsence } from '@/app/gestion/absence-actions';
import { dayDate, EXCUSED_DAYS, parisDay } from '@/server/absences';
import { formatDay } from '@/server/week';
import { ActionForm } from './ActionForm';
import { Badge, Empty, Field } from './bits';
import { DateTimeField } from './DateTimeField';
import { Section } from './Panel';
import { Removable, RemoveButton } from './Removable';
import { dangerButtonClass, inputClass } from './styles';

export type AbsenceRow = { id: string; startsOn: Date; endsOn: Date; reason: string };

/** Absences en cours et à venir d'un membre ; les passées sont dans son historique (ADR 0040). */
export function Absences({
  memberId,
  absences,
  own,
  manager,
}: {
  memberId: string;
  absences: AbsenceRow[];
  own: boolean;
  manager: boolean;
}) {
  const today = parisDay();
  const current = absences.filter((a) => a.endsOn >= dayDate(today));
  return (
    <Section title="Absences">
      {current.length === 0 ? (
        <div className="mb-5">
          <Empty>Aucune absence prévue.</Empty>
        </div>
      ) : (
        <ul className="mb-6 flex flex-col gap-2">
          {current.map((a) => {
            const started = a.startsOn <= dayDate(today);
            return (
              <Removable
                action={removeAbsence}
                key={a.id}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 border border-line bg-ground/40 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
                    Du {formatDay(a.startsOn)} au {formatDay(a.endsOn)}
                    <Badge tone={started ? 'high' : 'neutral'}>
                      {started ? 'En cours' : 'À venir'}
                    </Badge>
                  </p>
                  {a.reason && <p className="text-pretty text-xs text-mute">{a.reason}</p>}
                </div>
                {started && (own || manager) && (
                  <form action={endAbsence}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className={dangerButtonClass}>
                      De retour
                    </button>
                  </form>
                )}
                {(manager || (own && !started)) && <RemoveButton id={a.id} />}
              </Removable>
            );
          })}
        </ul>
      )}
      {(own || manager) && (
        <ActionForm
          action={addAbsence}
          submit="Noter l’absence"
          success="Absence notée."
          variant="ghost"
        >
          <input type="hidden" name="memberId" value={memberId} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Premier jour">
              <DateTimeField name="startsOn" withTime={false} required defaultValue={today} />
            </Field>
            <Field label="Dernier jour">
              <DateTimeField name="endsOn" withTime={false} required defaultValue={today} />
            </Field>
            <Field label="Raison (facultatif)" className="sm:col-span-2">
              <input name="reason" maxLength={300} className={inputClass} />
            </Field>
          </div>
          <p className="text-pretty text-sm text-mute">
            Quota non exigé à partir de {EXCUSED_DAYS} jours d’absence dans la semaine, du lundi au
            dimanche. La raison se lit seulement ici.
          </p>
        </ActionForm>
      )}
    </Section>
  );
}
