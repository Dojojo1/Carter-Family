import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { deleteAccount, deleteMember, linkAccount, setOwner } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { PageHero } from '@/components/gestion/PageHero';
import { Avatar } from '@/components/gestion/PersonalSpace';
import { MemberAccountForm, MemberForm, ResetPasswordForm } from '@/components/gestion/forms';
import {
  dangerButtonClass,
  inputClass,
  STATUS_DOT,
  STATUS_LABELS,
} from '@/components/gestion/styles';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Membres' };

const ACCOUNT_FIELDS = {
  id: true,
  username: true,
  isOwner: true,
  mustChangePassword: true,
} as const;

/**
 * Les membres de la famille. Chaque membre a son compte, créé avec lui : il se connecte avec son
 * nom RP et son grade donne les droits (ADR 0016, 0017).
 */
export default async function MembersPage() {
  const account = await requireAccount();
  const manageAccounts = can(account, 'accounts.manage');
  if (!manageAccounts && !can(account, 'members.view')) redirect('/gestion?refus=1');
  const editable = can(account, 'members.edit');
  const viewAll = can(account, 'personal.viewAll');
  const prisma = requireDatabase();
  const [members, grades, orphans] = await Promise.all([
    prisma.member.findMany({
      include: {
        grade: { select: { name: true, rank: true } },
        account: { select: ACCOUNT_FIELDS },
        _count: { select: { warnings: true } },
      },
      orderBy: [{ status: 'asc' }, { rpName: 'asc' }],
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } }),
    manageAccounts
      ? prisma.account.findMany({
          where: { memberId: null },
          orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
          select: ACCOUNT_FIELDS,
        })
      : [],
  ]);
  const withoutAccount = members.filter((m) => !m.account);
  // Tri par grade (le plus haut d'abord) ; le tri par statut puis nom est conservé à égalité.
  members.sort((a, b) => (a.grade?.rank ?? 999) - (b.grade?.rank ?? 999));

  return (
    <>
      <PageHero title="Membres">
        Les personnages de la famille, leur grade et leur compte. Le grade donne les droits.
      </PageHero>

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
                      {manageAccounts && (
                        <span>
                          {!m.account
                            ? 'Sans compte'
                            : m.account.mustChangePassword
                              ? 'Mot de passe provisoire'
                              : 'Compte actif'}
                        </span>
                      )}
                    </p>
                  </div>
                  {m.account?.isOwner && (
                    <span className="text-[0.66rem] uppercase tracking-[0.18em] text-accent">
                      Propriétaire
                    </span>
                  )}
                  {editable &&
                    m.id !== account.memberId &&
                    (!m.account?.isOwner || account.isOwner) && (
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
                {(editable || manageAccounts) && (
                  <details className="group px-3 pb-3 pl-[4.25rem]">
                    <summary className="w-fit cursor-pointer list-none text-xs text-mute transition-[color] duration-150 hover:text-ink">
                      <span className="group-open:hidden">Modifier</span>
                      <span className="hidden group-open:inline">Fermer</span>
                    </summary>
                    <div className="mt-4 flex flex-col gap-6">
                      {manageAccounts && (
                        <MemberAccess memberId={m.id} account={m.account} viewer={account} />
                      )}
                      {editable && (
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
                      )}
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      {orphans.length > 0 && (
        <Section
          title="Anciens comptes"
          action={<span className="text-xs tabular-nums text-mute">{orphans.length}</span>}
        >
          <p className="-mt-1 mb-4 max-w-[62ch] text-pretty text-sm text-mute">
            Comptes d’avant « un membre = un compte ». Sans personnage, ils n’ont aucun droit :
            rattache-le à son membre (il prendra son nom RP et gardera son mot de passe) ou
            supprime-le.
          </p>
          <ul>
            {orphans.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line py-3 last:border-0"
              >
                <p className="min-w-40 flex-1 text-[0.95rem]">
                  {a.username}
                  <span className="text-xs text-mute">
                    {a.isOwner ? ' · propriétaire' : ''}
                    {a.id === account.id ? ' · toi' : ''}
                  </span>
                </p>
                <form action={linkAccount} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <select
                    name="memberId"
                    required
                    defaultValue=""
                    aria-label={`Personnage de ${a.username}`}
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Choisir un membre
                    </option>
                    {withoutAccount.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.rpName}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className={linkButton}>
                    Rattacher
                  </button>
                </form>
                {(!a.isOwner || account.isOwner) && <ResetPasswordForm accountId={a.id} />}
                {a.id !== account.id && (!a.isOwner || account.isOwner) && (
                  <form action={deleteAccount}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className={dangerButtonClass}>
                      Supprimer
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

const linkButton =
  'inline-flex h-10 items-center px-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-ink';

/** L'accès du membre à la gestion : son compte, ou de quoi lui en créer un. */
function MemberAccess({
  memberId,
  account,
  viewer,
}: {
  memberId: string;
  account: { id: string; isOwner: boolean } | null;
  viewer: { id: string; isOwner: boolean };
}) {
  return (
    <section aria-label="Compte" className="border-b border-line pb-5">
      <p className="mb-3 text-[0.66rem] uppercase tracking-[0.18em] text-mute">
        Accès à la gestion
      </p>
      {account ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-mute">Se connecte avec son nom RP.</span>
          {(!account.isOwner || viewer.isOwner) && <ResetPasswordForm accountId={account.id} />}
          {/* Propriétaire = tous les droits ; seul un propriétaire le donne, jamais à lui-même. */}
          {viewer.isOwner && account.id !== viewer.id && (
            <form action={setOwner}>
              <input type="hidden" name="id" value={account.id} />
              <input type="hidden" name="owner" value={account.isOwner ? 'off' : 'on'} />
              <button type="submit" className={linkButton}>
                {account.isOwner ? 'Retirer « propriétaire »' : 'Rendre propriétaire'}
              </button>
            </form>
          )}
        </div>
      ) : (
        <MemberAccountForm memberId={memberId} />
      )}
    </section>
  );
}
