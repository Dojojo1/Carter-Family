import type { Metadata } from 'next';
import { deleteMember } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { MemberForm } from '@/components/gestion/forms';
import { STATUS_LABELS } from '@/components/gestion/styles';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Membres' };

export default async function MembersPage() {
  const account = await requireAccount('members.view');
  const editable = can(account, 'members.edit');
  const prisma = requireDatabase();
  const [members, grades] = await Promise.all([
    prisma.member.findMany({
      include: { grade: { select: { name: true, rank: true } } },
      orderBy: [{ status: 'asc' }, { rpName: 'asc' }],
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } }),
  ]);
  // Tri par grade (le plus haut d'abord), puis par nom.
  members.sort((a, b) => (a.grade?.rank ?? 999) - (b.grade?.rank ?? 999));

  return (
    <>
      <h1 className="font-display text-4xl">Membres</h1>
      {editable && (
        <Section title="Ajouter un membre">
          <MemberForm grades={grades} />
        </Section>
      )}
      <Section title={`Liste (${members.length})`}>
        {members.length === 0 ? (
          <p className="text-sm text-ivoire/50">Aucun membre pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-ivoire/10">
            {members.map((m) => (
              <li key={m.id} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="text-lg">{m.rpName}</p>
                    <p className="text-sm text-ivoire/50">
                      <span className="text-or">{m.grade?.name ?? 'Sans grade'}</span> ·{' '}
                      {STATUS_LABELS[m.status]} · arrivé le{' '}
                      {m.joinedAt.toLocaleDateString('fr-FR', { timeZone: 'UTC' })}
                    </p>
                    {m.note && <p className="mt-1 text-sm text-ivoire/65">{m.note}</p>}
                  </div>
                  {editable && (
                    <form action={deleteMember}>
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className="text-xs text-red-300/70 hover:text-red-300">
                        Supprimer
                      </button>
                    </form>
                  )}
                </div>
                {editable && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs uppercase tracking-[0.2em] text-ivoire/45 hover:text-ivoire">
                      Modifier
                    </summary>
                    <div className="mt-4">
                      <MemberForm
                        grades={grades}
                        member={{
                          id: m.id,
                          rpName: m.rpName,
                          gradeId: m.gradeId,
                          status: m.status,
                          joinedAt: m.joinedAt.toISOString().slice(0, 10),
                          note: m.note,
                        }}
                      />
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
