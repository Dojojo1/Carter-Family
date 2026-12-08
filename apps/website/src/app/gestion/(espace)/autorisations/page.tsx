import type { Metadata } from 'next';
import { deleteGrade, moveGrade, renameGrade, savePermissions } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { PageHero } from '@/components/gestion/PageHero';
import { managementBanners } from '@/config/assets';
import { GradeCreateForm, Submit } from '@/components/gestion/forms';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { PERMISSIONS } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Grades et droits' };

const smallButton =
  'grid size-10 place-items-center rounded-[10px] text-ivoire/55 transition-[background-color,color,scale] duration-150 hover:bg-ivoire/[0.05] hover:text-ivoire active:scale-[0.96] disabled:pointer-events-none disabled:opacity-20';

export default async function PermissionsPage() {
  await requireAccount('permissions.manage');
  const grades = await requireDatabase().grade.findMany({ orderBy: { rank: 'asc' } });

  return (
    <>
      <PageHero photos={[managementBanners.coffre]} title="Grades et droits">
        Coche ce que chaque grade peut faire. Le propriétaire garde toujours tous les droits.
      </PageHero>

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
              <span className="w-8 text-center text-xs tabular-nums text-ivoire/35">{i + 1}</span>
              <form action={renameGrade} className="flex min-w-0 flex-1 gap-2">
                <input type="hidden" name="id" value={g.id} />
                <input
                  name="name"
                  defaultValue={g.name}
                  maxLength={40}
                  aria-label={`Nom du grade ${g.name}`}
                  className={`${inputClass} h-10 min-w-0 max-w-xs flex-1`}
                />
                <button
                  type="submit"
                  className="h-10 rounded-[10px] px-3 text-xs text-or transition-[background-color,scale] duration-150 hover:bg-or/10 active:scale-[0.96]"
                >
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
  );
}
