import Link from 'next/link';
import type { Metadata } from 'next';
import { rereadRegistres, saveWeapon, setWeaponModel } from '@/app/gestion/weapon-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Empty, Field, Select, SubNav } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { WeaponLine } from '@/components/gestion/WeaponLine';
import { Section } from '@/components/gestion/Panel';
import { inputClass, weaponColumns } from '@/components/gestion/styles';
import {
  CATEGORY_LABELS,
  count,
  type ItemCategoryKey,
  WEAPON_CATEGORIES,
} from '@/config/management-labels';
import { WEAPON_MODELS } from '@/config/weapon-models';
import { isGenericWeaponName, sameItemName } from '@/server/item-category';
import { readOnce } from '@/server/one-shot';
import { can } from '@/server/permissions';
import { formatDateTime } from '@/server/week';
import { requireAccount, requireDatabase } from '@/server/session';
import { visibleWarehouses, visibleWeapons } from '@/server/warehouse-access';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Armes' };

type Option = { value: string; label: string };
type WeaponValues = {
  id: string;
  itemId: string;
  serial: string | null;
  warehouseId: string | null;
  holderId: string | null;
  ownerId: string | null;
  note: string;
};

const columnHead = 'text-[0.66rem] font-normal uppercase tracking-[0.18em] text-mute';
const VIEWS = ['armes', 'recap', 'ajouter'] as const;

function WeaponFields({
  weapon,
  models,
  places,
  members,
}: {
  weapon?: WeaponValues;
  models: Option[];
  places: Option[];
  members: Option[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {weapon && <input type="hidden" name="id" value={weapon.id} />}
      <Field label="Modèle">
        <Select
          name="itemId"
          required
          placeholder="—"
          options={models}
          defaultValue={weapon?.itemId}
        />
      </Field>
      <Field label="Numéro de série">
        <input
          name="serial"
          maxLength={24}
          defaultValue={weapon?.serial ?? ''}
          placeholder="à renseigner"
          className={cn(inputClass, 'uppercase')}
        />
      </Field>
      <Field label="Où est-elle ?">
        <Select
          name="place"
          options={places}
          defaultValue={
            weapon ? (weapon.warehouseId ? `w:${weapon.warehouseId}` : 'out') : places[0]?.value
          }
        />
      </Field>
      <Field label="Sortie par (si sortie)">
        <Select
          name="holderId"
          placeholder="—"
          options={members}
          defaultValue={weapon?.holderId ?? ''}
        />
      </Field>
      <Field label="Propriétaire">
        <Select
          name="ownerId"
          placeholder="— La famille —"
          options={members}
          defaultValue={weapon?.ownerId ?? ''}
        />
      </Field>
      <Field label="Note">
        <input
          name="note"
          maxLength={300}
          defaultValue={weapon?.note ?? ''}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

/**
 * Sous le lieu : la date de sortie, ou « Pas dans le registre » pour une arme qu'aucun dépôt ni
 * retrait des registres n'a placée (saisie à la main).
 */
function movedNote(weapon: { warehouseId: string | null; movedAt: Date | null }) {
  if (!weapon.movedAt) return 'Pas dans le registre';
  return weapon.warehouseId ? null : `Sortie le ${formatDateTime(weapon.movedAt)}`;
}

/** Les armes, une par une, rangées par type puis par modèle. */
export default async function WeaponsPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; type?: string }>;
}) {
  const account = await requireAccount('stock.view');
  const manage = can(account, 'stock.manage');
  const { vue: asked, type: askedType } = await searchParams;
  const view = VIEWS.find((v) => v === asked && (manage || v !== 'ajouter')) ?? 'armes';
  const prisma = requireDatabase();
  const [weapons, items, warehouses, members] = await Promise.all([
    // armes rangées dans un coffre réservé à d'autres grades : cachées ; sorties : visibles (ADR 0032)
    prisma.weapon.findMany({
      // les armes blanches sont dans le Stock
      where: { AND: [visibleWeapons(account), { item: { category: { not: 'MELEE_WEAPONS' } } }] },
      include: {
        item: { select: { name: true, category: true } },
        warehouse: { select: { name: true } },
        holder: { select: { rpName: true } },
        owner: { select: { rpName: true } },
      },
    }),
    prisma.item.findMany({
      where: { category: { in: [...WEAPON_CATEGORIES] } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, category: true },
    }),
    prisma.warehouse.findMany({
      where: visibleWarehouses(account),
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true },
    }),
  ]);

  const rereadPending =
    manage && view === 'armes' && Boolean((await readOnce(prisma, 'registres')).requested);
  const out = weapons.filter((w) => !w.warehouseId);
  const noSerial = weapons.filter((w) => !w.serial);
  const models = items.map((i) => ({
    value: i.id,
    label: `${i.name} · ${CATEGORY_LABELS[i.category]}`,
  }));
  const places = [
    ...warehouses.map((w) => ({ value: `w:${w.id}`, label: w.name })),
    { value: 'out', label: 'Sortie' },
  ];
  const memberOptions = members.map((m) => ({ value: m.id, label: m.rpName }));
  // Armes arrivées des registres sous un nom que le jeu donne à plusieurs modèles (« Pistolet ») :
  // à préciser une fois, d'après le numéro de série. Choix : les modèles du Catalogue et ceux de la
  // liste de la famille pas encore créés.
  const toSpecify = weapons
    .filter((w) => isGenericWeaponName(w.item.name))
    .sort((a, b) => (a.serial ?? '~').localeCompare(b.serial ?? '~'));
  const realModels = [
    ...items
      .filter((i) => !isGenericWeaponName(i.name))
      .map((i) => ({ name: i.name, category: i.category })),
    ...WEAPON_MODELS.filter((m) => !items.some((i) => sameItemName(i.name, m.name))),
  ];
  const modelChoices = WEAPON_CATEGORIES.flatMap((category: ItemCategoryKey) =>
    realModels
      .filter((m) => m.category === category)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => ({ value: m.name, label: `${m.name} · ${CATEGORY_LABELS[category]}` })),
  );

  // Un groupe par type (catégorie), chaque modèle à l'intérieur ; un modèle lu dans un registre
  // hors catégorie d'arme va dans « Autres ».
  const modelIds = new Set(items.map((i) => i.id));
  const extraModels = [
    ...new Map(
      weapons
        .filter((w) => !modelIds.has(w.itemId))
        .map((w) => [w.itemId, { id: w.itemId, name: w.item.name, category: w.item.category }]),
    ).values(),
  ];
  const types = [
    ...WEAPON_CATEGORIES.map((category: ItemCategoryKey) => ({
      key: category,
      title: CATEGORY_LABELS[category],
      models: items.filter((i) => i.category === category),
    })),
    { key: 'OTHER', title: 'Autres', models: extraModels },
  ]
    .map((t) => ({
      ...t,
      models: t.models.map((m) => {
        const list = weapons
          .filter((w) => w.itemId === m.id)
          .sort((a, b) => (a.serial ?? '~').localeCompare(b.serial ?? '~'));
        const inSafe = list.filter((w) => w.warehouseId).length;
        return { ...m, list, inSafe, out: list.length - inSafe };
      }),
    }))
    .map((t) => ({ ...t, total: t.models.reduce((s, m) => s + m.list.length, 0) }));
  const filledTypes = types.filter((t) => t.total > 0);
  // Un type à la fois : celui choisi dans les onglets, sinon le premier qui a des armes.
  const shown = filledTypes.find((t) => t.key === askedType) ?? filledTypes[0];

  return (
    <>
      <PageTitle title="Armes" />

      <SubNav
        clock
        base="/gestion/armes"
        current={view}
        items={[
          { key: 'armes', label: 'Armes' },
          { key: 'recap', label: 'Récapitulatif' },
          ...(manage ? [{ key: 'ajouter', label: 'Ajouter' }] : []),
        ]}
      />

      {view === 'armes' && (
        <>
          {filledTypes.length === 0 ? (
            <Empty>
              Aucune arme pour l’instant.{' '}
              {manage && 'Ajoute-les dans « Ajouter » ou laisse les registres les remplir.'}
            </Empty>
          ) : (
            <>
              <div className="-mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
                <nav aria-label="Type d’arme" className="flex flex-wrap gap-2">
                  {filledTypes.map((t) => (
                    <Link
                      key={t.key}
                      href={`/gestion/armes?type=${t.key}`}
                      scroll={false}
                      aria-current={t.key === shown?.key ? 'page' : undefined}
                      className={cn(
                        'flex h-10 items-center gap-3 border px-4 text-sm transition-[color,border-color,background-color] duration-200',
                        t.key === shown?.key
                          ? 'border-ink bg-ink text-ground'
                          : 'border-line text-mute hover:border-ink/60 hover:text-ink',
                      )}
                    >
                      {t.title}
                      <span className="text-[0.72rem] tabular-nums opacity-70">{t.total}</span>
                    </Link>
                  ))}
                </nav>
                <dl className="flex flex-wrap gap-x-7 gap-y-2">
                  {[
                    { label: 'armes', value: weapons.length },
                    { label: 'au coffre', value: weapons.length - out.length },
                    {
                      label: out.length > 1 ? 'sorties' : 'sortie',
                      value: out.length,
                      bad: out.length > 0,
                    },
                    { label: 'sans numéro', value: noSerial.length, bad: noSerial.length > 0 },
                  ].map((f) => (
                    <div key={f.label} className="flex items-baseline gap-2">
                      <dt className="order-2 text-[0.68rem] uppercase tracking-[0.18em] text-mute">
                        {f.label}
                      </dt>
                      <dd
                        className={cn(
                          'font-didone text-[1.6rem] leading-none tabular-nums',
                          f.bad ? 'text-danger' : 'text-ink',
                        )}
                      >
                        {count(f.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {manage && toSpecify.length > 0 && (
                <Section
                  title="Modèle à préciser"
                  action={<span className="tabular-nums">{toSpecify.length}</span>}
                >
                  <ul>
                    {toSpecify.map((w) => (
                      <li
                        key={w.id}
                        className="grid items-center gap-x-6 gap-y-2 border-b border-line py-3 sm:grid-cols-[10rem_12rem_1fr]"
                      >
                        <span className="font-mono">{w.serial ?? 'sans numéro'}</span>
                        <span className={w.warehouse ? 'text-mute' : 'text-danger'}>
                          {w.warehouse?.name ?? 'Sortie'}
                        </span>
                        <ActionForm
                          action={setWeaponModel}
                          submit="Valider"
                          success="Modèle enregistré."
                          variant="ghost"
                          inline
                        >
                          <input type="hidden" name="id" value={w.id} />
                          <Select
                            name="model"
                            required
                            placeholder={`${w.item.name} : lequel ?`}
                            options={modelChoices}
                            className="sm:min-w-[18rem]"
                          />
                        </ActionForm>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {shown && (
                <Section
                  title={shown.title}
                  action={<span className="tabular-nums">{shown.total}</span>}
                >
                  <div className="-mx-2 overflow-x-auto px-2">
                    <div className="min-w-[55rem]">
                      <div className={cn(weaponColumns, 'border-b border-line px-3 pb-3')}>
                        {['Numéro de série', 'Où', 'Sortie par', 'Propriétaire', 'Note', ''].map(
                          (h, i) => (
                            <span key={i} className={columnHead}>
                              {h}
                            </span>
                          ),
                        )}
                      </div>
                      {shown.models
                        .filter((m) => m.list.length > 0)
                        .map((m) => (
                          <div key={m.id}>
                            <h3 className="flex items-baseline justify-between gap-4 border-b border-line bg-or/[0.05] px-3 py-2.5">
                              <span className="font-didone text-[1.15rem] font-normal">
                                {m.name}
                              </span>
                              <span className="text-[0.78rem] tabular-nums text-mute">
                                {m.out === 0
                                  ? `${m.list.length} au coffre`
                                  : `${m.list.length} · ${m.inSafe} au coffre`}
                                {m.out > 0 && (
                                  <span className="text-danger">
                                    {' '}
                                    · {m.out} sortie{m.out > 1 ? 's' : ''}
                                  </span>
                                )}
                              </span>
                            </h3>
                            {m.list.map((w) =>
                              manage ? (
                                <WeaponLine
                                  key={w.id}
                                  weapon={w}
                                  places={places}
                                  members={memberOptions}
                                  moved={movedNote(w)}
                                />
                              ) : (
                                <div
                                  key={w.id}
                                  className={cn(
                                    weaponColumns,
                                    'min-h-11 border-b border-line px-3 py-2 text-[0.92rem]',
                                  )}
                                >
                                  <span className={cn('font-mono', !w.serial && 'text-mute')}>
                                    {w.serial ?? 'à renseigner'}
                                  </span>
                                  <span className={w.warehouse ? undefined : 'text-danger'}>
                                    {w.warehouse?.name ?? 'Sortie'}
                                    {movedNote(w) && (
                                      <span className="block text-xs text-mute">
                                        {movedNote(w)}
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-mute">
                                    {w.holder?.rpName ?? w.holderName ?? '—'}
                                  </span>
                                  <span className={w.owner ? undefined : 'text-mute'}>
                                    {w.owner?.rpName ?? 'La famille'}
                                  </span>
                                  <span className="italic text-mute">{w.note || '—'}</span>
                                  <span />
                                </div>
                              ),
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </Section>
              )}
            </>
          )}
        </>
      )}

      {view === 'armes' && manage && (
        <Section title="Vérifier les coffres">
          <p className="mb-4 text-sm text-mute">
            {rereadPending
              ? 'Demandé : le bot relit les registres dans la minute, puis les armes se replacent.'
              : 'Le bot relit tout l’historique des salons registre, ajoute les mouvements manqués et replace chaque arme selon son dernier dépôt ou retrait.'}
          </p>
          <ActionForm
            action={rereadRegistres}
            submit="Relire les registres"
            success="Demandé au bot."
            reset={false}
            variant="ghost"
          >
            {null}
          </ActionForm>
        </Section>
      )}

      {view === 'recap' && (
        <Section title="Récapitulatif" action="Calculé depuis la liste">
          {types.every((t) => t.models.length === 0) ? (
            <Empty>
              Aucun modèle d’arme. Ajoute-les dans Stock, onglet Catalogue (Pistolets, Fusils
              automatiques, Armes lourdes ou Armes blanches).
            </Empty>
          ) : (
            <div className="overflow-hidden border border-line">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28.75rem] border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className={cn(columnHead, 'border-b border-line px-4 py-3 text-left')}>
                        Modèle
                      </th>
                      {['Au coffre', 'Sorties', 'Total'].map((h) => (
                        <th
                          key={h}
                          className={cn(
                            columnHead,
                            'w-28 border-b border-line px-4 py-3 text-right',
                          )}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {types
                    .filter((t) => t.models.length > 0)
                    .map((t) => (
                      <tbody key={t.key}>
                        <tr>
                          <th
                            colSpan={3}
                            className="border-b border-line bg-or/[0.05] px-4 py-2.5 text-left font-didone text-[1.1rem] font-normal"
                          >
                            {t.title}
                          </th>
                          <td className="border-b border-line bg-or/[0.05] px-4 text-right tabular-nums text-mute">
                            {count(t.total)}
                          </td>
                        </tr>
                        {t.models.map((m) => (
                          <tr key={m.id} className={m.list.length === 0 ? 'text-mute' : undefined}>
                            <th
                              scope="row"
                              className="border-b border-line px-4 py-2.5 text-left font-normal"
                            >
                              {m.name}
                            </th>
                            <td className="border-b border-line px-4 text-right tabular-nums">
                              {count(m.inSafe)}
                            </td>
                            <td className="border-b border-line px-4 text-right tabular-nums">
                              {count(m.out)}
                            </td>
                            <td className="border-b border-line px-4 text-right font-medium tabular-nums">
                              {count(m.list.length)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    ))}
                  <tfoot>
                    <tr>
                      <th className="px-4 py-3.5 text-left font-didone text-[1.2rem] font-normal">
                        Total
                      </th>
                      <td className="px-4 text-right tabular-nums">
                        {count(weapons.length - out.length)}
                      </td>
                      <td className="px-4 text-right tabular-nums">{count(out.length)}</td>
                      <td className="px-4 text-right font-didone text-[1.4rem] tabular-nums">
                        {count(weapons.length)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </Section>
      )}

      {manage && view === 'ajouter' && (
        <Section title="Ajouter une arme">
          {models.length === 0 ? (
            <Empty>Ajoute d’abord les modèles dans Stock, onglet Catalogue.</Empty>
          ) : (
            <ActionForm action={saveWeapon} submit="Ajouter l’arme" success="Arme ajoutée.">
              <WeaponFields models={models} places={places} members={memberOptions} />
            </ActionForm>
          )}
        </Section>
      )}
    </>
  );
}
