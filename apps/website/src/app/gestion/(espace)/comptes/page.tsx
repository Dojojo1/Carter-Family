import type { Metadata } from 'next';
import { deleteAccount, updateAccountGrade } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { PageHero } from '@/components/gestion/PageHero';
import { managementBanners } from '@/config/assets';
import { AccountCreateForm, ResetPasswordForm } from '@/components/gestion/forms';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Comptes' };

export default async function AccountsPage() {
  const viewer = await requireAccount('accounts.manage');
  const prisma = requireDatabase();
  const [accounts, grades] = await Promise.all([
    prisma.account.findMany({
      orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
      select: { id: true, username: true, isOwner: true, mustChangePassword: true, gradeId: true },
    }),
    prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageHero photos={[managementBanners.hall]} title="Comptes">
        Qui peut se connecter à la gestion. Un mot de passe provisoire est généré à la création ; la
        personne le change à sa première connexion.
      </PageHero>

      <Section title="Créer un compte">
        <AccountCreateForm grades={grades} />
      </Section>

      <Section
        title="Comptes"
        action={<span className="text-xs tabular-nums text-ivoire/40">{accounts.length}</span>}
        flush
      >
        <ul className="flex flex-col gap-1">
          {accounts.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center gap-4 rounded-[10px] p-3 transition-[background-color] duration-150 hover:bg-ivoire/[0.025]"
            >
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-ivoire/[0.05] font-display text-lg uppercase text-or"
              >
                {a.username.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.95rem]">
                  {a.username}
                  {a.id === viewer.id && <span className="text-ivoire/40"> · toi</span>}
                </p>
                <p className="text-xs text-ivoire/50">
                  {a.isOwner ? (
                    <span className="text-or/90">Propriétaire · tous les droits</span>
                  ) : (
                    'Compte'
                  )}
                  {a.mustChangePassword && ' · mot de passe provisoire'}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {!a.isOwner && (
                  <form action={updateAccountGrade} className="flex gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <select
                      name="gradeId"
                      defaultValue={a.gradeId ?? ''}
                      aria-label={`Grade de ${a.username}`}
                      className={`${inputClass} h-10 w-40`}
                    >
                      <option value="">— Aucun —</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="h-10 rounded-[10px] px-3 text-xs text-or transition-[background-color,scale] duration-150 hover:bg-or/10 active:scale-[0.96]"
                    >
                      Appliquer
                    </button>
                  </form>
                )}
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
          ))}
        </ul>
      </Section>
    </>
  );
}
