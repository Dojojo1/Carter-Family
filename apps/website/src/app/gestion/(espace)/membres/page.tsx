import type { Metadata } from 'next';
import Link from 'next/link';
import { deleteMember } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { PageHero } from '@/components/gestion/PageHero';
import { Avatar } from '@/components/gestion/PersonalSpace';
import { MemberForm } from '@/components/gestion/forms';
import { dangerButtonClass, STATUS_DOT, STATUS_LABELS } from '@/components/gestion/styles';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Membres' };

export default async function MembersPage() {
  const account = await requireAccount('members.view');
  const editable = can(account, 'members.edit');
  const viewAll = can(account, 'personal.viewAll');
  const prisma = requireDatabase();
  const [members, grades] = await Promise.all([
    prisma.member.findMany({
      include: {
        grade: { select: { name: true, rank: true } },
        _count: { select: { warnings: true } },
      },
      orderBy: [{ status: 'asc' }, { rpName: 'asc' }],
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } }),
  ]);
  // Tri par grade (le plus haut d'abord) ; le tri par statut puis nom est conservé à égalité.
  members.sort((a, b) => (a.grade?.rank ?? 999) - (b.grade?.rank ?? 999));

  return (
    <>
      <PageHero title="Membres">Les personnages de la famille, leur grade et leur statut.</PageHero>

      {editable && (
        // Menu déroulant fermé par défaut : la liste passe en premier.
        <details className="group g-glass g-corners relative rounded-[14px]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 text-[0.98rem] transition-[background-color] duration-150 hover:bg-or/[0.07] [&::-webkit-details-marker]:hidden">
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="size-4 shrink-0 fill-none stroke-current stroke-2 text-mute transition-[rotate] duration-200 group-open:rotate-90"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
            Ajouter un membre
          </summary>
          <div className="border-t border-line p-5">
            <MemberForm grades={grades} />
          </div>
        </details>
      )}

      <Section
        title="Liste"
        action={<span className="text-xs tabular-nums text-mute">{members.length}</span>}
        flush
      >
        {members.length === 0 ? (
          <p className="px-3.5 pb-4 text-sm text-mute">Aucun membre pour l’instant.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {members.map((m) => (
              <li
                key={m.id}
                className="transition-[background-color] duration-150 hover:bg-line/50"
              >
                <div className="flex items-center gap-4 p-3">
                  <Avatar name={m.rpName} avatarId={m.avatarId} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.95rem] text-ink">
                      {viewAll || m.id === account.memberId ? (
                        <Link
                          href={
                            m.id === account.memberId ? '/gestion/moi' : `/gestion/membres/${m.id}`
                          }
                          className="underline decoration-accent/30 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-accent"
                        >
                          {m.rpName}
                        </Link>
                      ) : (
                        m.rpName
                      )}
                      {m._count.warnings > 0 && (
                        <span className="ml-2 text-xs text-danger">{m._count.warnings} avert.</span>
                      )}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
                      <span className="text-accent/90">{m.grade?.name ?? 'Sans grade'}</span>
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className={`size-1.5 rounded-full ${STATUS_DOT[m.status]}`}
                        />
                        {STATUS_LABELS[m.status]}
                      </span>
                      {m.phone && <span className="tabular-nums">Tél. {m.phone}</span>}
                      {m.gameId && <span className="tabular-nums">ID {m.gameId}</span>}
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
                  <p className="px-3 pb-3 pl-[4.25rem] text-pretty text-sm text-mute">{m.note}</p>
                )}
                {editable && (
                  <details className="group px-3 pb-3 pl-[4.25rem]">
                    <summary className="w-fit cursor-pointer list-none text-xs text-mute transition-[color] duration-150 hover:text-ink">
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
                          phone: m.phone,
                          gameId: m.gameId,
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
