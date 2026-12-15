import type { Metadata } from 'next';
import {
  deleteGrade,
  moveGrade,
  renameGrade,
  saveGradeRoles,
  savePermissions,
} from '@/app/gestion/grade-actions';
import { GradeCreateForm, Submit } from '@/components/gestion/forms';
import { PageClock, PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { PERMISSIONS, type Permission } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Le conseil des Accès' };

const smallButton =
  'grid size-10 place-items-center text-mute transition-[background-color,color,scale] duration-150 hover:text-ink active:scale-[0.96] disabled:pointer-events-none disabled:opacity-20';
const applyButton =
  'inline-flex h-10 items-center px-2 text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-ink';
const headCell =
  'border-b border-line bg-[rgb(18_16_17/0.55)] backdrop-blur-xl px-3 py-3.5 align-bottom text-[0.66rem] font-normal uppercase tracking-[0.18em]';

/** Les droits rangés par thème, dans l'ordre où on les cherche. */
const PERMISSION_GROUPS: { title: string; keys: Permission[] }[] = [
  {
    title: 'Membres',
    keys: ['members.view', 'members.edit', 'personal.viewAll', 'warnings.manage'],
  },
  {
    title: 'Stock et actions',
    keys: ['stock.view', 'stock.manage', 'activities.declare', 'transactions.declare'],
  },
  { title: 'Argent', keys: ['accounting.view', 'accounting.manage'] },
  { title: 'Agenda', keys: ['agenda.family'] },
  { title: 'Administration', keys: ['accounts.manage', 'permissions.manage', 'settings.manage'] },
];
const LABEL = new Map(PERMISSIONS.map((p) => [p.key, p.label]));

/**
 * Le conseil des Accès : quels rôles Discord sont des grades, ce que chaque grade a le droit de
 * faire, et l'ordre des grades. Le grade se donne aux membres.
 */
export default async function AccessCouncilPage() {
  await requireAccount('permissions.manage');
  const prisma = requireDatabase();
  const [grades, roles] = await Promise.all([
    prisma.grade.findMany({
      orderBy: { rank: 'asc' },
      include: {
        discordRole: { select: { color: true } },
        _count: { select: { members: true } },
      },
    }),
    prisma.discordRole.findMany({
      orderBy: { position: 'desc' },
      include: { grade: { select: { id: true } } },
    }),
  ]);
  const manualGrades = grades.filter((g) => !g.discordRoleId);
  const gradeRoleCount = roles.filter((r) => r.grade).length;

  return (
    <>
      <PageTitle title="Le conseil des Accès" />

      {/* Menu déroulant : les rôles du serveur à retenir comme grades. */}
      <details className="group g-glass g-traced relative rounded-[0.875rem]">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 text-[0.98rem] transition-[background-color] duration-150 hover:bg-or/[0.07] [&::-webkit-details-marker]:hidden">
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="size-4 shrink-0 fill-none stroke-current stroke-2 text-mute transition-[rotate] duration-200 group-open:rotate-90"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
          <span>
            Rôles de la famille — <b className="font-medium tabular-nums">{gradeRoleCount}</b>
            <span className="text-mute"> retenus sur {roles.length}</span>
          </span>
          <PageClock className="ml-auto max-sm:hidden" />
        </summary>
        <div className="border-t border-line p-5">
          {roles.length === 0 ? (
            <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
              Aucun rôle reçu pour l’instant. Dès que le bot sera connecté au serveur, tous les
              rôles Discord apparaîtront ici : il suffira de cocher ceux qui sont des grades.
            </p>
          ) : (
            <form action={saveGradeRoles} className="flex flex-col gap-5">
              <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
                Coche les rôles qui sont des grades de la famille. Leur nom et leur ordre suivent
                Discord.
              </p>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {roles.map((role) => (
                  <li key={role.id}>
                    <label className="flex h-12 cursor-pointer items-center gap-3 border border-line bg-ground/40 px-3.5 transition-[background-color,border-color] duration-150 hover:bg-line/50 has-[:checked]:border-ink">
                      <input
                        type="checkbox"
                        name="role"
                        value={role.id}
                        defaultChecked={Boolean(role.grade)}
                        className="size-[1.125rem] shrink-0 cursor-pointer accent-ink"
                      />
                      <RoleDot color={role.color} />
                      <span className="min-w-0 truncate text-[0.95rem]">{role.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div>
                <Submit>Enregistrer les rôles</Submit>
              </div>
            </form>
          )}
        </div>
      </details>

      <Section title="Les droits" action="Une colonne par grade">
        {grades.length === 0 ? (
          <p className="text-sm text-mute">
            Retiens d’abord des rôles de la famille ci-dessus, ou ajoute un grade à la main plus
            bas.
          </p>
        ) : (
          <form action={savePermissions} className="flex flex-col gap-5">
            {/* Cadre à défilement : les grades restent en haut, les droits à gauche. */}
            <div className="overflow-hidden border border-line">
              <div className="max-h-[min(70vh,45rem)] w-full overflow-auto overscroll-contain [scrollbar-color:var(--color-line)_transparent]">
                <table
                  style={{ minWidth: `${15 + (grades.length + 1) * 8.125}rem` }}
                  className="w-full table-fixed border-separate border-spacing-0 text-sm"
                >
                  <thead>
                    <tr>
                      <th
                        className={`${headCell} sticky top-0 left-0 z-30 w-40 text-left text-mute sm:w-60`}
                      >
                        Droit
                      </th>
                      <th className={`${headCell} sticky top-0 z-20 text-center text-mute`}>
                        Propriétaire
                      </th>
                      {grades.map((g) => (
                        <th key={g.id} className={`${headCell} sticky top-0 z-20 text-center`}>
                          <span className="inline-flex items-center gap-2 text-ink">
                            {g.discordRole && <RoleDot color={g.discordRole.color} />}
                            {g.name}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {PERMISSION_GROUPS.map((group) => (
                    <tbody key={group.title}>
                      <tr>
                        <th
                          scope="rowgroup"
                          className="sticky left-0 z-10 border-b border-line bg-[rgb(26_23_18/0.88)] backdrop-blur-md px-4 py-2.5 text-left font-didone text-[1.1rem] font-normal"
                        >
                          {group.title}
                        </th>
                        <td
                          colSpan={grades.length + 1}
                          className="border-b border-line bg-or/[0.05]"
                        />
                      </tr>
                      {group.keys.map((key) => (
                        <tr key={key} className="group/row">
                          <th
                            scope="row"
                            className="sticky left-0 z-10 border-b border-line bg-[rgb(18_16_17/0.55)] backdrop-blur-xl px-4 py-1.5 text-left font-normal text-ink transition-[background-color,box-shadow] duration-150 group-hover/row:bg-[rgb(40_34_24/0.92)] group-hover/row:shadow-[inset_2px_0_0_var(--color-or)]"
                          >
                            {LABEL.get(key)}
                          </th>
                          <td className="border-b border-line text-center text-mute transition-[background-color] duration-150 group-hover/row:bg-or/[0.07]">
                            <span aria-label="Toujours" className="text-[1rem]">
                              ✓
                            </span>
                          </td>
                          {grades.map((g) => (
                            <td
                              key={g.id}
                              className="border-b border-line px-2 py-1.5 text-center transition-[background-color] duration-150 group-hover/row:bg-or/[0.07]"
                            >
                              <label className="relative mx-auto grid size-10 cursor-pointer place-items-center">
                                <input
                                  type="checkbox"
                                  name={`perm:${g.id}`}
                                  value={key}
                                  defaultChecked={g.permissions.includes(key)}
                                  aria-label={`${g.name} : ${LABEL.get(key)}`}
                                  className="peer sr-only"
                                />
                                <span className="grid size-7 place-items-center border border-line text-transparent transition-[background-color,border-color,color] duration-150 hover:border-mute peer-checked:border-ink peer-checked:bg-ink peer-checked:text-ground peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                                  <svg
                                    viewBox="0 0 24 24"
                                    aria-hidden
                                    className="size-4 fill-none stroke-current stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]"
                                  >
                                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                                  </svg>
                                </span>
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Submit>Enregistrer les droits</Submit>
              <p className="flex items-center gap-2 text-sm text-mute">
                <span className="inline-block size-4 border border-line" /> pas d’accès
                <span className="ml-3 inline-block size-4 bg-ink" /> accès
              </p>
            </div>
          </form>
        )}
      </Section>

      <Section
        title="Les grades"
        action={<span className="tabular-nums">{grades.length} grades</span>}
      >
        <p className="-mt-1 mb-5 max-w-[62ch] text-pretty text-sm leading-relaxed text-mute">
          Du plus haut au plus bas. Ceux de Discord suivent le serveur ; ceux ajoutés à la main se
          renomment et se déplacent ici.
        </p>
        {grades.length > 0 && (
          <ol className="mb-8">
            {grades.map((g, rank) => {
              const manual = manualGrades.indexOf(g);
              return (
                <li
                  key={g.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3"
                >
                  <span className="w-6 font-didone text-[1.2rem] tabular-nums text-mute">
                    {rank + 1}
                  </span>
                  {manual === -1 ? (
                    <span className="flex min-w-0 flex-1 items-center gap-2.5">
                      <RoleDot color={g.discordRole?.color ?? 0} />
                      <span className="truncate text-[0.98rem]">{g.name}</span>
                      <span className="text-xs text-mute">rôle Discord</span>
                    </span>
                  ) : (
                    // largeur minimale : sur téléphone, le nombre de membres et les boutons passent dessous
                    // au lieu d'écraser le champ
                    <form action={renameGrade} className="flex min-w-56 flex-1 items-center gap-2">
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
                  )}
                  <span className="text-xs tabular-nums text-mute">
                    {g._count.members} membre{g._count.members > 1 ? 's' : ''}
                  </span>
                  {manual !== -1 && (
                    <div className="flex items-center gap-1">
                      {(['up', 'down'] as const).map((direction) => (
                        <form key={direction} action={moveGrade}>
                          <input type="hidden" name="id" value={g.id} />
                          <input type="hidden" name="direction" value={direction} />
                          <button
                            type="submit"
                            disabled={
                              direction === 'up' ? manual === 0 : manual === manualGrades.length - 1
                            }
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
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <div className="max-w-xl border border-line p-5 sm:p-6">
          <h3 className="mb-1 font-didone text-[1.4rem]">Ajouter un grade</h3>
          <p className="mb-4 text-sm text-mute">
            Pour un grade qui n’existe pas sur Discord. Il se place après ceux de Discord.
          </p>
          <GradeCreateForm />
        </div>
      </Section>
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
