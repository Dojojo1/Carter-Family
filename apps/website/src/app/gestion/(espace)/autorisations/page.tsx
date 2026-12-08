import type { Metadata } from 'next';
import { deleteGrade, moveGrade, renameGrade, savePermissions } from '@/app/gestion/actions';
import { Section } from '@/components/gestion/Panel';
import { GradeCreateForm, Submit } from '@/components/gestion/forms';
import { inputClass } from '@/components/gestion/styles';
import { PERMISSIONS } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Autorisations' };

export default async function PermissionsPage() {
  await requireAccount('permissions.manage');
  const grades = await requireDatabase().grade.findMany({ orderBy: { rank: 'asc' } });

  return (
    <>
      <h1 className="font-display text-4xl">Autorisations</h1>

      <Section title="Accès par grade">
        <p className="mb-5 text-sm text-ivoire/55">
          Coche ce que chaque grade peut faire. Le propriétaire a toujours tous les droits.
        </p>
        {grades.length === 0 ? (
          <p className="text-sm text-ivoire/50">Ajoute d’abord un grade ci-dessous.</p>
        ) : (
          <form action={savePermissions} className="flex flex-col gap-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.15em] text-ivoire/50">
                    <th className="py-2 pr-4 font-normal">Grade</th>
                    {PERMISSIONS.map((p) => (
                      <th key={p.key} className="px-3 py-2 text-center font-normal">
                        {p.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivoire/10">
                  {grades.map((g) => (
                    <tr key={g.id}>
                      <th scope="row" className="py-3 pr-4 text-left font-normal">
                        {g.name}
                      </th>
                      {PERMISSIONS.map((p) => (
                        <td key={p.key} className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            name={`perm:${g.id}`}
                            value={p.key}
                            defaultChecked={g.permissions.includes(p.key)}
                            aria-label={`${g.name} : ${p.label}`}
                            className="size-4 accent-[#b89a56]"
                          />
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

      <Section title="Grades (du plus haut au plus bas)">
        <ul className="mb-6 divide-y divide-ivoire/10">
          {grades.map((g, i) => (
            <li key={g.id} className="flex flex-wrap items-center gap-3 py-3">
              <form action={renameGrade} className="flex gap-2">
                <input type="hidden" name="id" value={g.id} />
                <input
                  name="name"
                  defaultValue={g.name}
                  maxLength={40}
                  aria-label={`Nom du grade ${g.name}`}
                  className={inputClass + ' w-48'}
                />
                <button type="submit" className="text-xs text-or hover:underline">
                  Renommer
                </button>
              </form>
              <div className="ml-auto flex items-center gap-3 text-xs">
                {(['up', 'down'] as const).map((direction) => (
                  <form key={direction} action={moveGrade}>
                    <input type="hidden" name="id" value={g.id} />
                    <input type="hidden" name="direction" value={direction} />
                    <button
                      type="submit"
                      disabled={direction === 'up' ? i === 0 : i === grades.length - 1}
                      aria-label={`${direction === 'up' ? 'Monter' : 'Descendre'} ${g.name}`}
                      className="px-1 text-ivoire/60 hover:text-ivoire disabled:opacity-20"
                    >
                      {direction === 'up' ? '↑' : '↓'}
                    </button>
                  </form>
                ))}
                <form action={deleteGrade}>
                  <input type="hidden" name="id" value={g.id} />
                  <button type="submit" className="text-red-300/70 hover:text-red-300">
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
