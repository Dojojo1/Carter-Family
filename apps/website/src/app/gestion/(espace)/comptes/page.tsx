import type { Metadata } from 'next';
import { deleteAccount, updateAccountGrade } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { AccountCreateForm, ResetPasswordForm } from '@/components/gestion/forms';
import { inputClass } from '@/components/gestion/styles';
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
      <h1 className="font-display text-4xl">Comptes</h1>
      <Section title="Créer un compte">
        <p className="mb-4 text-sm text-ivoire/55">
          Un mot de passe provisoire est généré : transmets-le en privé, la personne le changera à
          sa première connexion.
        </p>
        <AccountCreateForm grades={grades} />
      </Section>
      <Section title={`Comptes (${accounts.length})`}>
        <ul className="divide-y divide-ivoire/10">
          {accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
              <div>
                <p className="text-lg">
                  {a.username}
                  {a.id === viewer.id && <span className="text-sm text-ivoire/40"> (toi)</span>}
                </p>
                <p className="text-sm text-ivoire/50">
                  {a.isOwner ? (
                    <span className="text-or">Propriétaire — tous les droits</span>
                  ) : null}
                  {a.mustChangePassword ? ' · mot de passe provisoire' : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-4">
                {!a.isOwner && (
                  <form action={updateAccountGrade} className="flex gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <select
                      name="gradeId"
                      defaultValue={a.gradeId ?? ''}
                      aria-label={`Grade de ${a.username}`}
                      className={inputClass + ' w-40'}
                    >
                      <option value="">— Aucun —</option>
                      {grades.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="text-xs text-or hover:underline">
                      Appliquer
                    </button>
                  </form>
                )}
                {(!a.isOwner || viewer.isOwner) && <ResetPasswordForm accountId={a.id} />}
                {!a.isOwner && a.id !== viewer.id && (
                  <form action={deleteAccount}>
                    <input type="hidden" name="id" value={a.id} />
                    <button
                      type="submit"
                      className="py-2 text-xs text-red-300/70 hover:text-red-300"
                    >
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
