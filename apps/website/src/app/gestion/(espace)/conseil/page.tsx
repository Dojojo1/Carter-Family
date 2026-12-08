import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  deleteAccount,
  deleteGrade,
  moveGrade,
  renameGrade,
  saveGradeRoles,
  savePermissions,
  updateAccountGrade,
} from '@/app/gestion/actions';
import { linkAccountMember } from '@/app/gestion/member-actions';
import {
  AccountCreateForm,
  GradeCreateForm,
  ResetPasswordForm,
  Submit,
} from '@/components/gestion/forms';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { can, PERMISSIONS } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Le conseil des Accès' };

const smallButton =
  'grid size-10 place-items-center text-mute transition-[background-color,color,scale] duration-150 hover:text-ink active:scale-[0.96] disabled:pointer-events-none disabled:opacity-20';

const applyButton =
  'inline-flex h-10 items-center px-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-ink';

/**
 * Le conseil des Accès : les comptes (qui entre dans la gestion), puis les grades — tirés des rôles
 * Discord ou ajoutés à la main — et leurs droits (ce que chacun peut y faire).
 * Chaque partie n'apparaît qu'au compte qui a le droit correspondant.
 */
export default async function AccessCouncilPage() {
  const viewer = await requireAccount();
  const manageAccounts = can(viewer, 'accounts.manage');
  const managePermissions = can(viewer, 'permissions.manage');
  if (!manageAccounts && !managePermissions) redirect('/gestion?refus=1');

  const prisma = requireDatabase();
  const [accounts, grades, roles, members] = await Promise.all([
    manageAccounts
      ? prisma.account.findMany({
          orderBy: [{ isOwner: 'desc' }, { username: 'asc' }],
          select: {
            id: true,
            username: true,
            isOwner: true,
            mustChangePassword: true,
            gradeId: true,
            memberId: true,
          },
        })
      : Promise.resolve([]),
    prisma.grade.findMany({
      orderBy: { rank: 'asc' },
      include: { discordRole: { select: { color: true } } },
    }),
    managePermissions
      ? prisma.discordRole.findMany({
          orderBy: { position: 'desc' },
          include: { grade: { select: { id: true } } },
        })
      : Promise.resolve([]),
    manageAccounts
      ? prisma.member.findMany({ orderBy: { rpName: 'asc' }, select: { id: true, rpName: true } })
      : Promise.resolve([]),
  ]);
  const manualGrades = grades.filter((g) => !g.discordRoleId);
  const gradeRoleCount = roles.filter((r) => r.grade).length;

  return (
    <>
      <PageHero title="Le conseil des Accès">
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
            action={<span className="text-xs tabular-nums text-mute">{accounts.length}</span>}
            flush
          >
            <ul className="flex flex-col gap-1">
              {accounts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-4 p-3 transition-[background-color] duration-150 hover:bg-line/50"
                >
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-line/50 font-didone text-lg uppercase text-accent"
                  >
                    {a.username.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.95rem]">
                      {a.username}
                      {a.id === viewer.id && <span className="text-mute"> · toi</span>}
                    </p>
                    <p className="text-xs text-mute">
                      {a.isOwner ? (
                        <span className="text-accent/90">Propriétaire · tous les droits</span>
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
                    <form action={linkAccountMember} className="flex gap-2">
                      <input type="hidden" name="id" value={a.id} />
                      <select
                        name="memberId"
                        defaultValue={a.memberId ?? ''}
                        aria-label={`Personnage de ${a.username}`}
                        className={`${inputClass} h-10 w-44`}
                      >
                        <option value="">— Personnage —</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.rpName}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className={applyButton}>
                        Relier
                      </button>
                    </form>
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
          <Section
            title="Grades du serveur Discord"
            action={
              roles.length > 0 && (
                <span className="text-xs tabular-nums text-mute">
                  {gradeRoleCount} / {roles.length} rôles
                </span>
              )
            }
          >
            {roles.length === 0 ? (
              <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
                Aucun rôle reçu pour l’instant. Dès que le bot sera connecté au serveur, tous les
                rôles Discord apparaîtront ici : il suffira de cocher ceux qui sont des grades.
              </p>
            ) : (
              <form action={saveGradeRoles} className="flex flex-col gap-5">
                <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
                  Coche les rôles qui sont des grades de la famille. Leur nom et leur ordre suivent
                  Discord ; leurs droits se règlent juste en dessous.
                </p>
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {roles.map((role) => (
                    <li key={role.id}>
                      <label className="flex h-12 cursor-pointer items-center gap-3 bg-ground/40 px-3.5 border border-line transition-[background-color,border-color] duration-150 hover:bg-line/50 has-[:checked]:bg-accent/15 has-[:checked]:border-accent">
                        <input
                          type="checkbox"
                          name="role"
                          value={role.id}
                          defaultChecked={Boolean(role.grade)}
                          className="size-[18px] shrink-0 cursor-pointer accent-accent"
                        />
                        <RoleDot color={role.color} />
                        <span className="min-w-0 truncate text-[0.95rem]">{role.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div>
                  <Submit>Enregistrer les grades</Submit>
                </div>
              </form>
            )}
          </Section>

          <Section title="Droits par grade">
            {grades.length === 0 ? (
              <p className="text-sm text-mute">
                Coche d’abord des rôles Discord ci-dessus, ou ajoute un grade à la main plus bas.
              </p>
            ) : (
              <form action={savePermissions} className="flex flex-col gap-5">
                <div className="-mx-2 overflow-x-auto px-2">
                  {/* Une ligne par droit, une colonne par grade : lisible même avec 15 droits. */}
                  <table
                    style={{ minWidth: 240 + grades.length * 96 }}
                    className="w-full border-separate border-spacing-0 text-sm"
                  >
                    <thead>
                      <tr className="text-xs text-mute">
                        <th className="pb-3 pr-4 text-left font-normal">Droit</th>
                        {grades.map((g) => (
                          <th key={g.id} className="px-2 pb-3 text-center font-normal">
                            <span className="inline-flex items-center gap-1.5 text-ink">
                              {g.discordRole && <RoleDot color={g.discordRole.color} />}
                              {g.name}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {PERMISSIONS.map((p) => (
                        <tr key={p.key} className="[&>*]:border-t [&>*]:border-line">
                          <th scope="row" className="py-2 pr-4 text-left font-normal text-ink">
                            {p.label}
                          </th>
                          {grades.map((g) => (
                            <td key={g.id} className="px-2 py-0.5 text-center">
                              {/* Zone cliquable de 40 px autour de la case */}
                              <label className="mx-auto grid size-10 cursor-pointer place-items-center transition-[background-color] duration-150 hover:bg-line/50">
                                <input
                                  type="checkbox"
                                  name={`perm:${g.id}`}
                                  value={p.key}
                                  defaultChecked={g.permissions.includes(p.key)}
                                  aria-label={`${g.name} : ${p.label}`}
                                  className="size-[18px] cursor-pointer accent-accent"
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

          <Section title="Grades ajoutés à la main">
            <p className="mb-4 max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
              Pour un grade qui n’existe pas sur Discord. Ils se placent après ceux de Discord.
            </p>
            {manualGrades.length > 0 && (
              <ul className="mb-6 flex flex-col gap-2">
                {manualGrades.map((g, i) => (
                  <li
                    key={g.id}
                    className="flex flex-wrap items-center gap-2 bg-ground/40 p-2 border border-line"
                  >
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
                            disabled={direction === 'up' ? i === 0 : i === manualGrades.length - 1}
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
            )}
            <GradeCreateForm />
          </Section>
        </>
      )}
    </>
  );
}

/** Pastille de la couleur du rôle Discord (gris discret quand le rôle n'en a pas). */
function RoleDot({ color }: { color: number }) {
  return (
    <span
      aria-hidden
      className="size-2.5 shrink-0 rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
      style={{
        backgroundColor: color
          ? `#${color.toString(16).padStart(6, '0')}`
          : 'rgb(231 224 210 / 0.3)',
      }}
    />
  );
}
