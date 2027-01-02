import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { deleteAccount, setOwner } from '@/app/gestion/account-actions';
import { deleteMember } from '@/app/gestion/member-actions';
import { Section } from '@/components/gestion/Panel';
import { PageTitle } from '@/components/gestion/PageClock';
import { Avatar } from '@/components/gestion/PersonalSpace';
import {
  DiscordUserForm,
  MemberAccountForm,
  MemberForm,
  ResetPasswordForm,
} from '@/components/gestion/forms';
import { STATUS_DOT, STATUS_LABELS } from '@/components/gestion/styles';
import { dayDate, parisDay } from '@/server/absences';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay } from '@/server/week';
import { SubNav } from '@/components/gestion/bits';
import { Removable, RemoveButton } from '@/components/gestion/Removable';
import { NoteForButton } from '@/components/gestion/NotingFor';

export const metadata: Metadata = { title: 'Membres' };

const ACCOUNT_FIELDS = {
  id: true,
  username: true,
  isOwner: true,
  mustChangePassword: true,
  accessRevokedAt: true,
} as const;

/**
 * Les membres de la famille. Chaque membre a son compte, créé avec lui : il se connecte avec son
 * nom RP et son grade donne les droits (ADR 0016, 0017).
 */
export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const account = await requireAccount();
  const manageAccounts = can(account, 'accounts.manage');
  if (!manageAccounts && !can(account, 'members.view')) redirect('/gestion?refus=1');
  const editable = can(account, 'members.edit');
  const viewAll = can(account, 'personal.viewAll');
  const adding = editable && (await searchParams).vue === 'ajouter';
  const prisma = requireDatabase();
  const nav = editable && (
    <SubNav
      base="/gestion/membres"
      current={adding ? 'ajouter' : 'liste'}
      items={[
        { key: 'liste', label: 'Liste' },
        { key: 'ajouter', label: 'Ajouter un membre' },
      ]}
    />
  );
  const gradesQuery = prisma.grade.findMany({
    orderBy: { rank: 'asc' },
    select: { id: true, name: true },
  });

  if (adding)
    return (
      <>
        <PageTitle title="Ajouter un membre" />
        {nav}
        <Section clock title="Ajouter un membre">
          <MemberForm grades={await gradesQuery} />
        </Section>
      </>
    );

  const today = dayDate(parisDay());
  const [members, grades, orphans] = await Promise.all([
    prisma.member.findMany({
      include: {
        grade: { select: { name: true, rank: true } },
        account: { select: ACCOUNT_FIELDS },
        // la première absence pas encore finie : en cours ou à venir (ADR 0040)
        absences: {
          where: { endsOn: { gte: today } },
          orderBy: { startsOn: 'asc' },
          take: 1,
        },
        _count: { select: { warnings: true } },
      },
      orderBy: [{ status: 'asc' }, { rpName: 'asc' }],
    }),
    gradesQuery,
    manageAccounts
      ? prisma.account.findMany({
          where: { memberId: null },
          orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
          select: ACCOUNT_FIELDS,
        })
      : [],
  ]);
  // Tri par grade (le plus haut d'abord) ; le tri par statut puis nom est conservé à égalité.
  members.sort((a, b) => (a.grade?.rank ?? 999) - (b.grade?.rank ?? 999));

  return (
    <>
      <PageTitle title="Membres" />

      {nav}

      <Section
        clock
        title="Liste"
        action={<span className="text-xs tabular-nums text-mute">{members.length}</span>}
        flush
      >
        {members.length === 0 ? (
          <p className="px-3.5 pb-4 text-sm text-mute">Aucun membre pour l’instant.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {members.map((m) => (
              <Removable
                action={deleteMember}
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
                      <MemberStatus status={m.status} absence={m.absences[0]} today={today} />
                      {m.phone && <span className="tabular-nums">Tél. {m.phone}</span>}
                      {m.gameId && <span className="tabular-nums">ID {m.gameId}</span>}
                      <span className="tabular-nums">
                        depuis le {m.joinedAt.toLocaleDateString('fr-FR', { timeZone: 'UTC' })}
                      </span>
                      {manageAccounts && (
                        <span>
                          {!m.account
                            ? 'Sans compte'
                            : m.account.accessRevokedAt && !m.account.isOwner
                              ? 'Accès retiré (rôle Discord)'
                              : m.account.mustChangePassword
                                ? 'Mot de passe provisoire'
                                : 'Compte actif'}
                        </span>
                      )}
                    </p>
                  </div>
                  {account.isOwner && m.id !== account.memberId && m.status !== 'LEFT' && (
                    <NoteForButton memberId={m.id} name={m.rpName} />
                  )}
                  {m.account?.isOwner && (
                    <span className="text-[0.66rem] uppercase tracking-[0.18em] text-accent">
                      Propriétaire
                    </span>
                  )}
                  {editable &&
                    m.id !== account.memberId &&
                    (!m.account?.isOwner || account.isOwner) && <RemoveButton id={m.id} />}
                </div>
                {m.note && (
                  <p className="px-3 pb-3 pl-[4.25rem] text-pretty text-sm text-mute">{m.note}</p>
                )}
                {(editable || manageAccounts) && (
                  <details className="group px-3 pb-3 pl-[4.25rem]">
                    <summary className="relative w-fit cursor-pointer list-none text-xs after:absolute after:-inset-x-3 after:-inset-y-3 after:content-[''] text-mute transition-[color] duration-150 hover:text-ink">
                      <span className="group-open:hidden">Modifier</span>
                      <span className="hidden group-open:inline">Fermer</span>
                    </summary>
                    <div className="mt-4 flex flex-col gap-6">
                      {manageAccounts && (
                        <MemberAccess
                          memberId={m.id}
                          discordUserId={m.discordUserId}
                          account={m.account}
                          viewer={account}
                        />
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
              </Removable>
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
            Comptes d’avant « un membre = un compte », sans fiche membre. Ils n’ont aucun droit sauf
            s’ils sont propriétaires : supprime-les quand ils ne servent plus.
          </p>
          <ul>
            {orphans.map((a) => (
              <Removable
                action={deleteAccount}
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
                {(!a.isOwner || account.isOwner) && <ResetPasswordForm accountId={a.id} />}
                {a.id !== account.id && (!a.isOwner || account.isOwner) && (
                  <RemoveButton id={a.id} />
                )}
              </Removable>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

/** Statut du membre ; une absence déclarée en cours l'emporte sur « Actif ». */
function MemberStatus({
  status,
  absence,
  today,
}: {
  status: keyof typeof STATUS_LABELS;
  absence: { startsOn: Date; endsOn: Date } | undefined;
  today: Date;
}) {
  const away = status === 'ACTIVE' && absence && absence.startsOn <= today;
  return (
    <>
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden
          className={`size-1.5 rounded-full ${STATUS_DOT[away ? 'ABSENT' : status]}`}
        />
        {away ? `Absent jusqu’au ${formatDay(absence.endsOn)}` : STATUS_LABELS[status]}
      </span>
      {status === 'ACTIVE' && absence && !away && (
        <span>
          Absence prévue du {formatDay(absence.startsOn)} au {formatDay(absence.endsOn)}
        </span>
      )}
    </>
  );
}

const linkButton =
  'inline-flex h-10 items-center px-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-ink';

/** L'accès du membre à la gestion : son compte, ou de quoi lui en créer un. */
function MemberAccess({
  memberId,
  discordUserId,
  account,
  viewer,
}: {
  memberId: string;
  discordUserId: string | null;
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
          <span className="text-mute">Se connecte avec son nom et prénom.</span>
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
      {(!account?.isOwner || viewer.isOwner) && (
        <div className="mt-4">
          <DiscordUserForm memberId={memberId} value={discordUserId} />
        </div>
      )}
    </section>
  );
}
