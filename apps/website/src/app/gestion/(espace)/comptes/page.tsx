import type { Metadata } from 'next';
import { deleteAccount, updateAccount } from '@/app/gestion/actions';
import { AccountCreateForm, ResetPasswordForm } from '@/components/gestion/forms';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { requireAccount, requireDatabase } from '@/server/session';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Comptes' };

const applyButton =
  'inline-flex h-10 items-center px-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-ink';
const columnHead = 'text-[0.66rem] font-normal uppercase tracking-[0.18em] text-mute';
const columns = 'xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_410px]';

/** Les comptes : qui entre dans la gestion, avec quel personnage et quel grade. */
export default async function AccountsPage() {
  const viewer = await requireAccount('accounts.manage');
  const prisma = requireDatabase();
  const [accounts, grades, members] = await Promise.all([
    prisma.account.findMany({
      orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
      select: {
        id: true,
        username: true,
        isOwner: true,
        mustChangePassword: true,
        gradeId: true,
        memberId: true,
      },
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } }),
    prisma.member.findMany({ orderBy: { rpName: 'asc' }, select: { id: true, rpName: true } }),
  ]);

  return (
    <>
      <PageHero title="Comptes">
        Qui entre dans la gestion. Chaque ligne : le compte, son personnage dans la famille et son
        grade. Change ce qu’il faut puis «&nbsp;Enregistrer&nbsp;».
      </PageHero>

      <Section
        title="Les comptes"
        action={<span className="tabular-nums">{accounts.length} comptes</span>}
      >
        <div className={cn('hidden gap-4 border-b border-line pb-3 xl:grid', columns)}>
          <span className={columnHead}>Compte</span>
          <span className={columnHead}>Personnage</span>
          <span className={columnHead}>Grade</span>
          <span className="sr-only">Actions</span>
        </div>
        <ul>
          {accounts.map((a) => {
            const form = `account-${a.id}`;
            return (
              <li
                key={a.id}
                className={cn(
                  'grid gap-x-4 gap-y-3 border-b border-line py-4 sm:grid-cols-2 xl:items-center',
                  columns,
                )}
              >
                <form id={form} action={updateAccount} className="hidden">
                  <input type="hidden" name="id" value={a.id} />
                </form>
                <div className="flex min-w-0 items-center gap-3 sm:col-span-2 xl:col-span-1">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-line/50 font-didone text-lg uppercase text-accent"
                  >
                    {a.username.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[0.98rem]">
                      {a.username}
                      {a.id === viewer.id && <span className="text-mute"> · toi</span>}
                    </p>
                    <p className="text-xs text-mute">
                      {a.isOwner ? 'Propriétaire' : 'Compte'}
                      {a.mustChangePassword && ' · mot de passe provisoire'}
                    </p>
                  </div>
                </div>
                <label className="min-w-0">
                  <span className={cn(columnHead, 'xl:sr-only')}>Personnage</span>
                  <select
                    form={form}
                    name="memberId"
                    defaultValue={a.memberId ?? ''}
                    className={inputClass}
                  >
                    <option value="">— Aucun —</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.rpName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0">
                  <span className={cn(columnHead, 'xl:sr-only')}>Grade</span>
                  {a.isOwner ? (
                    <span className="flex h-11 items-center text-[0.95rem] text-mute">
                      Tous les droits
                    </span>
                  ) : (
                    <select
                      form={form}
                      name="gradeId"
                      defaultValue={a.gradeId ?? ''}
                      className={inputClass}
                    >
                      <option value="">— Aucun —</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:col-span-2 xl:col-span-1 xl:flex-nowrap xl:justify-end">
                  <button type="submit" form={form} className={applyButton}>
                    Enregistrer
                  </button>
                  {(!a.isOwner || viewer.isOwner) && <ResetPasswordForm accountId={a.id} />}
                  {!a.isOwner && a.id !== viewer.id && (
                    <form action={deleteAccount}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className={dangerButtonClass}>
                        Supprimer
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Nouveau compte">
        <p className="-mt-1 mb-5 max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
          Un mot de passe provisoire s’affiche une seule fois : transmets-le en privé, il devra être
          changé à la première connexion.
        </p>
        <AccountCreateForm grades={grades} />
      </Section>
    </>
  );
}
