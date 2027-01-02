import { addPrivateNote, removePrivateNote } from '@/app/gestion/note-actions';
import { formatDateTime } from '@/server/week';
import { cn } from '@/utils/cn';
import { ActionForm } from './ActionForm';
import { Empty, Field } from './bits';
import { Removable, RemoveButton } from './Removable';
import { textareaClass } from './styles';

export type PrivateNoteRow = { id: string; text: string; authorName: string; createdAt: Date };

/**
 * Notes privées d'un membre ou d'un groupe (ADR 0040). À n'afficher, et à ne lire en base, que pour
 * un compte qui a le droit « notes.private ».
 */
export function PrivateNotes({
  target,
  targetId,
  notes,
}: {
  target: 'member' | 'crew';
  targetId: string;
  notes: PrivateNoteRow[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {notes.length === 0 ? (
        <Empty>Aucune note privée.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {notes.map((n) => (
            <Removable
              action={removePrivateNote}
              key={n.id}
              className="flex flex-wrap items-center gap-3 border border-line bg-ground/40 p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line text-pretty break-words text-sm text-ink">
                  {n.text}
                </p>
                <p className="text-xs text-mute">
                  {formatDateTime(n.createdAt)} · par {n.authorName}
                </p>
              </div>
              <RemoveButton id={n.id} label="Enlever" />
            </Removable>
          ))}
        </ul>
      )}
      <ActionForm
        action={addPrivateNote}
        submit="Ajouter la note"
        success="Note ajoutée."
        variant="ghost"
        inline={target === 'member'}
      >
        <input type="hidden" name="target" value={target} />
        <input type="hidden" name="targetId" value={targetId} />
        <Field label="Nouvelle note privée">
          <textarea
            name="text"
            required
            maxLength={2000}
            rows={1}
            className={cn(textareaClass, 'min-h-11 [field-sizing:content]')}
          />
        </Field>
      </ActionForm>
    </div>
  );
}
