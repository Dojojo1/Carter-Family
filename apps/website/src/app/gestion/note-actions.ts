'use server';

import type { FormState } from '@/app/gestion/form-state';
import { field, firstIssue, idSchema, text } from '@/server/form-data';
import { changed } from '@/server/live';
import { requireAccount, requireDatabase } from '@/server/session';

/** Note privée sur un membre ou sur un groupe (ADR 0040) : droit « notes.private » seulement. */
export async function addPrivateNote(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount('notes.private');
  const content = text(2000).min(1, 'Écris la note.').safeParse(field(formData, 'text'));
  if (!content.success) return { error: firstIssue(content.error) };
  const id = idSchema.parse(field(formData, 'targetId'));
  const target = field(formData, 'target') === 'crew' ? { crewId: id } : { memberId: id };
  await requireDatabase().privateNote.create({
    data: { ...target, text: content.data, authorName: account.username },
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

export async function removePrivateNote(formData: FormData) {
  await requireAccount('notes.private');
  await requireDatabase().privateNote.deleteMany({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  changed('/gestion', 'layout');
}
