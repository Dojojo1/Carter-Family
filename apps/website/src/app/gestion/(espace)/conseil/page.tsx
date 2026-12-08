import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  deleteAccount,
  deleteGrade,
  moveGrade,
  renameGrade,
  savePermissions,
  updateAccountGrade,
} from '@/app/gestion/actions';
import {
  AccountCreateForm,
  GradeCreateForm,
  ResetPasswordForm,
  Submit,
} from '@/components/gestion/forms';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { can, PERMISSIONS } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Le conseil des Accès' };

const smallButton =
  'grid size-10 place-items-center rounded-[10px] text-ivoire/55 transition-[background-color,color,scale] duration-150 hover:bg-ivoire/[0.05] hover:text-ivoire active:scale-[0.96] disabled:pointer-events-none disabled:opacity-20';

const applyButton =
  'h-10 rounded-[10px] px-3 text-xs text-or transition-[background-color,scale] duration-150 hover:bg-or/10 active:scale-[0.96]';

/**
 * Le conseil des Accès : les comptes (qui entre dans la gestion), puis les grades et leurs droits
 * (ce que chacun peut y faire). Chaque partie n'apparaît qu'au compte qui a le droit correspondant.
 */
export default async function AccessCouncilPage() {
  const viewer = await requireAccount();
  const manageAccounts = can(viewer, 'accounts.manage');
  const managePermissions = can(viewer, 'permissions.manage');
  if (!manageAccounts && !managePermissions) redirect('/gestion?refus=1');

  const prisma = requireDatabase();
  const [accounts, grades] = await Promise.all([
    manageAccounts
      ? prisma.account.findMany({
          orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
          select: {
            id: true,
            username: true,
            isOwner: true,
            mustChangePassword: true,
            gradeId: true,
          },
        })
      : Promise.resolve([]),
    prisma.grade.findMany({ orderBy: { rank: 'asc' } }),
  ]);

  return (
    <>
      <PageHero photos={[managementBanners.coffre]} title="Le conseil des Accès">
        Qui entre dans la gestion, et ce que chaque grade a le droit d’y faire. Le propriétaire
        garde toujours tous les droits.
      </PageHero>

      {manageAccounts && (
        <>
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
                        <button type="submit" className={applyButton}>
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
      )}

      {managePermissions && (
        <>
          <Section title="Droits par grade">
            {grades.length === 0 ? (
              <p className="text-sm text-ivoire/50">Ajoute d’abord un grade ci-dessous.</p>
            ) : (
              <form action={savePermissions} className="flex flex-col gap-5">
                <div className="-mx-2 overflow-x-auto px-2">
                  <table className="w-full min-w-[600px] border-separate border-spacing-0 text-sm">
                    <thead>
                      <tr className="text-xs text-ivoire/45">
                        <th className="pb-3 pr-4 text-left font-normal">Grade</th>
                        {PERMISSIONS.map((p) => (
                          <th key={p.key} className="px-2 pb-3 text-center font-normal">
                            {p.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {grades.map((g) => (
                        <tr key={g.id} className="[&>*]:border-t [&>*]:border-ivoire/[0.06]">
                          <th scope="row" className="py-3 pr-4 text-left font-normal text-ivoire">
                            {g.name}
                          </th>
                          {PERMISSIONS.map((p) => (
                            <td key={p.key} className="px-2 py-1 text-center">
                              {/* Zone cliquable de 40 px autour de la case */}
                              <label className="mx-auto grid size-10 cursor-pointer place-items-center rounded-[10px] transition-[background-color] duration-150 hover:bg-ivoire/[0.04]">
                                <input
                                  type="checkbox"
                                  name={`perm:${g.id}`}
                                  value={p.key}
                                  defaultChecked={g.permissions.includes(p.key)}
                                  aria-label={`${g.name} : ${p.label}`}
                                  className="size-[18px] cursor-pointer rounded accent-[#b89a56]"
                                />
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <Submit>Enregistrer les autorisations</Submit>
                </div>
              </form>
            )}
          </Section>

          <Section title="Hiérarchie des grades">
            <ul className="mb-6 flex flex-col gap-2">
              {grades.map((g, i) => (
                <li
                  key={g.id}
                  className="flex flex-wrap items-center gap-2 rounded-[14px] bg-noir/40 p-2 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
                >
                  <span className="w-8 text-center text-xs tabular-nums text-ivoire/35">
                    {i + 1}
                  </span>
                  <form action={renameGrade} className="flex min-w-0 flex-1 gap-2">
                    <input type="hidden" name="id" value={g.id} />
                    <input
                      name="name"
                      defaultValue={g.name}
                      maxLength={40}
                      aria-label={`Nom du grade ${g.name}`}
                      className={`${inputClass} h-10 min-w-0 max-w-xs flex-1`}
                    />
                    <button type="submit" className={applyButton}>
                      Renommer
                    </button>
                  </form>
                  <div className="flex items-center gap-1">
                    {(['up', 'down'] as const).map((direction) => (
                      <form key={direction} action={moveGrade}>
                        <input type="hidden" name="id" value={g.id} />
                        <input type="hidden" name="direction" value={direction} />
                        <button
                          type="submit"
                          disabled={direction === 'up' ? i === 0 : i === grades.length - 1}
                          aria-label={`${direction === 'up' ? 'Monter' : 'Descendre'} ${g.name}`}
                          className={smallButton}
                        >
                          {direction === 'up' ? '↑' : '↓'}
                        </button>
                      </form>
                    ))}
                    <form action={deleteGrade}>
                      <input type="hidden" name="id" value={g.id} />
                      <button type="submit" className={dangerButtonClass}>
                        Supprimer
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
            <GradeCreateForm />
          </Section>
        </>
      )}
    </>
  );
}
