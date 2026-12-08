import type { Metadata } from 'next';
import { deleteMember } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { PageHero } from '@/components/gestion/PageHero';
import { managementBanners } from '@/config/assets';
import { MemberForm } from '@/components/gestion/forms';
import { dangerButtonClass, STATUS_DOT, STATUS_LABELS } from '@/components/gestion/styles';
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
  // Tri par grade (le plus haut d'abord) ; le tri par statut puis nom est conservé à égalité.
  members.sort((a, b) => (a.grade?.rank ?? 999) - (b.grade?.rank ?? 999));

  return (
    <>
      <PageHero photos={[managementBanners.conseil]} title="Membres">
        Les personnages de la famille, leur grade et leur statut.
      </PageHero>

      {editable && (
        <Section title="Ajouter un membre">
          <MemberForm grades={grades} />
        </Section>
      )}

      <Section
        title="Liste"
        action={<span className="text-xs tabular-nums text-ivoire/40">{members.length}</span>}
        flush
      >
        {members.length === 0 ? (
          <p className="px-3.5 pb-4 text-sm text-ivoire/50">Aucun membre pour l’instant.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {members.map((m) => (
              <li
                key={m.id}
                className="rounded-[10px] transition-[background-color] duration-150 hover:bg-ivoire/[0.025]"
              >
                <div className="flex items-center gap-4 p-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-ivoire/[0.05] font-display text-lg uppercase text-or"
                  >
                    {m.rpName.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.95rem] text-ivoire">{m.rpName}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ivoire/50">
                      <span className="text-or/90">{m.grade?.name ?? 'Sans grade'}</span>
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className={`size-1.5 rounded-full ${STATUS_DOT[m.status]}`}
                        />
                        {STATUS_LABELS[m.status]}
                      </span>
                      <span className="tabular-nums">
                        depuis le {m.joinedAt.toLocaleDateString('fr-FR', { timeZone: 'UTC' })}
                      </span>
                    </p>
                  </div>
                  {editable && (
                    <form action={deleteMember}>
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className={dangerButtonClass}>
                        Supprimer
                      </button>
                    </form>
                  )}
                </div>
                {m.note && (
                  <p className="px-3 pb-3 pl-[4.25rem] text-pretty text-sm text-ivoire/60">
                    {m.note}
                  </p>
                )}
                {editable && (
                  <details className="group px-3 pb-3 pl-[4.25rem]">
                    <summary className="w-fit cursor-pointer list-none text-xs text-ivoire/40 transition-[color] duration-150 hover:text-ivoire">
                      <span className="group-open:hidden">Modifier</span>
                      <span className="hidden group-open:inline">Fermer</span>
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
