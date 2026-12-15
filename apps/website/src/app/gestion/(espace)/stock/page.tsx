import Link from 'next/link';
import type { Metadata } from 'next';
import {
  addMovement,
  deleteItem,
  deleteMovement,
  deleteWarehouse,
  recountWarehouse,
  saveItem,
  saveWarehouse,
  setInventory,
  setThreshold,
} from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import {
  Badge,
  Disclosure,
  Empty,
  Field,
  Help,
  options,
  Select,
  SubNav,
  Table,
} from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, fileInputClass, inputClass } from '@/components/gestion/styles';
import {
  CATEGORY_LABELS,
  isWeaponCategory,
  type ItemCategoryKey,
  count,
  LEVEL_LABELS,
  MOVEMENT_LABELS,
  WAREHOUSE_CATEGORIES,
} from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { stockByWarehouse, stockLevel } from '@/server/stock';
import { formatDateTime, toParisInput } from '@/server/week';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Stock' };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const warehouseCategoryOptions = WAREHOUSE_CATEGORIES.map((key) => ({
  value: key,
  label: CATEGORY_LABELS[key],
}));

type ItemValues = {
  id?: string;
  name?: string;
  category?: string;
  urgentBelow?: number | null;
  okUpTo?: number | null;
  unitPrice?: number;
};

function ItemFields({ item }: { item?: ItemValues }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {item?.id && <input type="hidden" name="id" value={item.id} />}
      <Field label="Nom (comme dans le registre)">
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={item?.name}
          className={inputClass}
        />
      </Field>
      <Field label="Catégorie">
        <Select
          name="category"
          options={options(CATEGORY_LABELS)}
          defaultValue={item?.category ?? 'MISC'}
        />
      </Field>
      <Field label="Seuil min : alerte sous (total)">
        <input
          name="urgentBelow"
          type="number"
          min={0}
          defaultValue={item?.urgentBelow ?? ''}
          className={inputClass}
        />
      </Field>
      <Field label="Trop au-dessus de (total)">
        <input
          name="okUpTo"
          type="number"
          min={0}
          defaultValue={item?.okUpTo ?? ''}
          className={inputClass}
        />
      </Field>
      <Field label="Prix moyen ($)">
        <input
          name="unitPrice"
          type="number"
          min={0}
          defaultValue={item?.unitPrice ?? 0}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

const VIEWS = ['stock', 'alertes', 'coffres', 'mouvements', 'saisie', 'catalogue'] as const;

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; coffre?: string }>;
}) {
  const account = await requireAccount('stock.view');
  const manage = can(account, 'stock.manage');
  const { vue: asked, coffre } = await searchParams;
  const view =
    VIEWS.find(
      (v) => v === asked && (manage || v === 'alertes' || v === 'coffres' || v === 'mouvements'),
    ) ?? 'stock';
  const prisma = requireDatabase();

  const [allItems, warehouses, members, stock, recent] = await Promise.all([
    prisma.item.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] }),
    prisma.warehouse.findMany({ orderBy: { name: 'asc' } }),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true },
    }),
    stockByWarehouse(prisma),
    prisma.movement.findMany({
      orderBy: { at: 'desc' },
      take: 30,
      include: {
        item: { select: { name: true } },
        warehouse: { select: { name: true } },
      },
    }),
  ]);

  // Les armes ont leur onglet : le stock ne compte que le reste.
  const items = allItems.filter((i) => !isWeaponCategory(i.category));
  const totals = new Map<string, number>();
  for (const byItem of stock.values())
    for (const [itemId, qty] of byItem) totals.set(itemId, (totals.get(itemId) ?? 0) + qty);
  const urgent = items.filter((i) => stockLevel(totals.get(i.id) ?? 0, i) === 'urgent');
  // Vue par coffre : le coffre choisi, sinon le premier qui contient quelque chose.
  const objectsIn = (id: string) => items.filter((i) => (stock.get(id)?.get(i.id) ?? 0) !== 0);
  const safe =
    warehouses.find((w) => w.id === coffre) ??
    warehouses.find((w) => objectsIn(w.id).length > 0) ??
    warehouses[0];
  const inSafe = safe
    ? objectsIn(safe.id).map((item) => ({ item, quantity: stock.get(safe.id)?.get(item.id) ?? 0 }))
    : [];
  // Recomptage : les objets de la catégorie du coffre, et tout ce qui s'y trouve déjà.
  const toRecount = safe
    ? items.filter(
        (i) =>
          (safe.category !== null && i.category === safe.category) ||
          (stock.get(safe.id)?.get(i.id) ?? 0) !== 0,
      )
    : [];
  // Stock rangé par catégorie de coffre (ADR 0013) ; les coffres sans catégorie viennent à la fin.
  const groups = [...WAREHOUSE_CATEGORIES, null].flatMap((category) => {
    const safes = warehouses.filter((w) => (w.category ?? null) === category);
    const rows = items
      .map((item) => {
        const where = safes.filter((w) => (stock.get(w.id)?.get(item.id) ?? 0) > 0);
        const quantity = where.reduce((sum, w) => sum + (stock.get(w.id)?.get(item.id) ?? 0), 0);
        return { item, quantity, where };
      })
      .filter((row) => row.quantity > 0);
    return safes.length && rows.length ? [{ category, safes, rows }] : [];
  });
  const empty = items.filter(
    (i) => (totals.get(i.id) ?? 0) <= 0 && (i.urgentBelow !== null || i.okUpTo !== null),
  );
  const itemOptions = items.map((i) => ({ value: i.id, label: i.name }));
  const warehouseOptions = warehouses.map((w) => ({ value: w.id, label: w.name }));

  return (
    <>
      <PageTitle title="Stock" />

      <SubNav
        clock
        base="/gestion/stock"
        current={view}
        items={[
          { key: 'stock', label: 'Stock général' },
          { key: 'alertes', label: 'Alertes', count: urgent.length || undefined, alert: true },
          { key: 'coffres', label: 'Par coffre', count: warehouses.length },
          { key: 'mouvements', label: 'Mouvements' },
          ...(manage
            ? [
                { key: 'saisie', label: 'Saisie à la main' },
                { key: 'catalogue', label: 'Catalogue', count: allItems.length },
              ]
            : []),
        ]}
      />

      {view === 'stock' && (
        <>
          {groups.length === 0 && empty.length === 0 && (
            <Section title="Stock général">
              <Empty>
                Aucun stock pour l’instant. Dès que le bot lira les salons registre de tes
                entrepôts, chaque retrait et dépôt viendra remplir ce tableau.
              </Empty>
            </Section>
          )}
          {groups.map(({ category, safes, rows }) => (
            <Section
              key={category ?? 'none'}
              title={category ? CATEGORY_LABELS[category] : 'Sans catégorie'}
              action={
                <span className="tabular-nums">
                  {safes.length} coffre{safes.length > 1 ? 's' : ''}
                </span>
              }
            >
              <Table head={['Objet', 'Ici', 'Où', 'Niveau (total)']}>
                {rows.map(({ item, quantity, where }) => {
                  const level = stockLevel(totals.get(item.id) ?? 0, item);
                  return (
                    <tr key={item.id}>
                      <th scope="row" className="text-left font-normal">
                        <span className="text-ink">{item.name}</span>
                        <span className="block text-xs text-mute">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                      </th>
                      <td className="font-didone text-[1.35rem] tabular-nums">{count(quantity)}</td>
                      <td className="text-[0.85rem] text-mute">
                        {where.map((w) => w.name).join(' · ')}
                      </td>
                      <td>{level && <Badge tone={level}>{LEVEL_LABELS[level]}</Badge>}</td>
                    </tr>
                  );
                })}
              </Table>
            </Section>
          ))}
          {empty.length > 0 && (
            <Section title="À zéro">
              <p className="text-[0.95rem] text-mute">{empty.map((i) => i.name).join(' · ')}</p>
            </Section>
          )}
        </>
      )}

      {view === 'alertes' && (
        <>
          <Section title="Alertes">
            {urgent.length === 0 ? (
              <Empty>
                Aucune alerte. Un objet arrive ici quand son stock passe sous son seuil urgent,
                réglé dans le Catalogue.
              </Empty>
            ) : (
              <Table head={['Objet', 'Reste', 'Seuil urgent', 'Où']}>
                {urgent.map((item) => (
                  <tr key={item.id}>
                    <th scope="row" className="text-left font-normal">
                      <span className="text-ink">{item.name}</span>
                      <span className="block text-xs text-mute">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                    </th>
                    <td className="font-didone text-[1.35rem] tabular-nums text-danger">
                      {count(totals.get(item.id) ?? 0)}
                    </td>
                    <td className="tabular-nums text-mute">
                      {item.urgentBelow === null ? '—' : `sous ${count(item.urgentBelow)}`}
                    </td>
                    <td className="text-[0.85rem] text-mute">
                      {warehouses
                        .filter((w) => (stock.get(w.id)?.get(item.id) ?? 0) > 0)
                        .map((w) => w.name)
                        .join(' · ') || '—'}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
          {manage && (
            <Section title="Seuils d’alerte">
              <Help>
                Un objet passe en alerte quand le total de tous les coffres descend sous son seuil
                min. Vide = pas d’alerte.
              </Help>
              <ul className="flex flex-col">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/10 py-3"
                  >
                    <span className="min-w-40 flex-1 text-ink">
                      {item.name}
                      <span className="block text-xs text-mute">
                        {CATEGORY_LABELS[item.category]} · {count(totals.get(item.id) ?? 0)} en
                        stock
                      </span>
                    </span>
                    <ActionForm
                      action={setThreshold}
                      submit="OK"
                      success="Seuil réglé."
                      reset={false}
                      variant="ghost"
                      className="flex-row items-center gap-3"
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <label className="flex items-center gap-2 text-[0.8rem] text-mute">
                        Alerte sous
                        <input
                          name="urgentBelow"
                          type="number"
                          min={0}
                          defaultValue={item.urgentBelow ?? ''}
                          aria-label={`Seuil min de ${item.name}`}
                          className={cn(inputClass, 'w-24 text-right')}
                        />
                      </label>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </>
      )}

      {view === 'coffres' && (
        <>
          {warehouses.length === 0 ? (
            <Empty>
              Aucun coffre pour l’instant.
              {manage && ' Ajoute-les dans « Gérer les coffres », plus bas.'}
            </Empty>
          ) : (
            <nav aria-label="Choisir un coffre" className="-mt-2 flex flex-col gap-5">
              {[...WAREHOUSE_CATEGORIES, null].map((category) => {
                const safes = warehouses.filter((w) => (w.category ?? null) === category);
                if (safes.length === 0) return null;
                return (
                  <div key={category ?? 'none'}>
                    <p className="mb-2 text-[0.68rem] uppercase tracking-[0.2em] text-mute">
                      {category ? CATEGORY_LABELS[category] : 'Sans catégorie'}
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {safes.map((w) => (
                        <li key={w.id}>
                          <Link
                            href={`/gestion/stock?vue=coffres&coffre=${w.id}`}
                            scroll={false}
                            aria-current={w.id === safe?.id ? 'page' : undefined}
                            className={cn(
                              'flex h-14 items-center gap-3 rounded-[0.75rem] py-1.5 pl-1.5 pr-4 text-sm transition-[color,background-color,box-shadow] duration-200',
                              w.id === safe?.id
                                ? 'bg-white/10 text-ink shadow-[inset_0_0_0_1px_rgba(216,180,106,0.6)]'
                                : 'bg-white/[0.03] text-mute shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:text-ink',
                            )}
                          >
                            {w.imageId ? (
                              // eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API
                              <img
                                src={`${BASE}/api/images/${w.imageId}`}
                                alt=""
                                className="size-11 rounded-[0.5rem] object-cover"
                              />
                            ) : (
                              <span className="grid size-11 place-items-center rounded-[0.5rem] bg-white/[0.04] font-didone text-lg text-mute">
                                {w.name.slice(0, 1)}
                              </span>
                            )}
                            {w.name}
                            <span className="text-[0.72rem] tabular-nums opacity-70">
                              {objectsIn(w.id).length}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </nav>
          )}
          {safe && (
            <Section
              title={safe.name}
              action={
                <span className="text-[0.82rem] tabular-nums text-mute">
                  {inSafe.length} objet{inSafe.length > 1 ? 's' : ''}
                </span>
              }
            >
              {safe.imageId && (
                <a href={`${BASE}/api/images/${safe.imageId}`} data-zoom="coffre" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                  <img
                    src={`${BASE}/api/images/${safe.imageId}`}
                    alt={`Photo du coffre ${safe.name}`}
                    className="mb-6 aspect-[21/9] w-full rounded-[0.625rem] object-cover outline outline-1 -outline-offset-1 outline-white/10"
                  />
                </a>
              )}
              {inSafe.length === 0 ? (
                <Empty>Ce coffre est vide.</Empty>
              ) : (
                <Table head={['Objet', 'Dans ce coffre', 'Sur le total']} minWidth={480}>
                  {inSafe.map(({ item, quantity }) => (
                    <tr key={item.id}>
                      <th scope="row" className="text-left font-normal">
                        <span className="text-ink">{item.name}</span>
                        <span className="block text-xs text-mute">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                      </th>
                      <td className="font-didone text-[1.35rem] tabular-nums">{count(quantity)}</td>
                      <td className="tabular-nums text-mute">{count(totals.get(item.id) ?? 0)}</td>
                    </tr>
                  ))}
                </Table>
              )}
              {manage && (
                <div className="mt-6" key={safe.id}>
                  <Disclosure summary="Recompter ce coffre">
                    <Help>
                      Indique ce qu’il y a vraiment dans le coffre : l’écart avec le stock calculé
                      devient une correction. Une case laissée telle quelle ne change rien. Une
                      nouvelle ligne ajoute l’objet au catalogue
                      {safe.category ? ` (${CATEGORY_LABELS[safe.category]})` : ' (Divers)'}.
                    </Help>
                    <ActionForm
                      action={recountWarehouse}
                      submit="Mettre à jour le coffre"
                      success="Coffre mis à jour."
                      variant="ghost"
                    >
                      <input type="hidden" name="warehouseId" value={safe.id} />
                      {toRecount.length > 0 && (
                        <Table head={['Objet', 'Calculé', 'Réellement présent']} minWidth={420}>
                          {toRecount.map((item) => {
                            const now = stock.get(safe.id)?.get(item.id) ?? 0;
                            return (
                              <tr key={item.id}>
                                <th scope="row" className="text-left font-normal text-ink">
                                  <label htmlFor={`recount-${item.id}`}>{item.name}</label>
                                  <input type="hidden" name="itemId" value={item.id} />
                                </th>
                                <td className="tabular-nums text-mute">{count(now)}</td>
                                <td className="w-40">
                                  <input
                                    id={`recount-${item.id}`}
                                    name={`count-${item.id}`}
                                    type="number"
                                    min={0}
                                    inputMode="numeric"
                                    defaultValue={now}
                                    className={inputClass}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </Table>
                      )}
                      <p className="mb-3 mt-6 text-[0.68rem] uppercase tracking-[0.2em] text-mute">
                        Nouvel objet dans ce coffre
                      </p>
                      <div className="grid gap-3">
                        {[0, 1, 2].map((row) => (
                          <div key={row} className="grid grid-cols-[1fr_9rem] gap-3">
                            <input
                              name="newName"
                              maxLength={80}
                              aria-label={`Nom du nouvel objet ${row + 1}`}
                              placeholder="Nom, comme dans le registre"
                              className={inputClass}
                            />
                            <input
                              name="newCount"
                              type="number"
                              min={0}
                              inputMode="numeric"
                              aria-label={`Quantité du nouvel objet ${row + 1}`}
                              placeholder="Quantité"
                              className={inputClass}
                            />
                          </div>
                        ))}
                      </div>
                    </ActionForm>
                  </Disclosure>
                </div>
              )}
            </Section>
          )}
          {manage && (
            <details className="group mt-10 g-glass g-traced relative rounded-[0.875rem]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 text-[0.98rem] transition-[background-color] duration-150 hover:bg-or/[0.07] [&::-webkit-details-marker]:hidden">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-4 shrink-0 fill-none stroke-current stroke-2 text-mute transition-[rotate] duration-200 group-open:rotate-90"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
                Gérer les coffres
                <span className="text-[0.82rem] tabular-nums text-mute">{warehouses.length}</span>
              </summary>
              <div className="border-t border-white/10 p-5">
                <Help>
                  Chaque entrepôt a son salon registre sur Discord. Pour l’identifiant : clic droit
                  sur le salon, « Copier l’identifiant » (mode développeur de Discord activé). Sans
                  catégorie choisie, elle est devinée du nom du salon (« entrepot-drogue-01 » :
                  Drogue).
                </Help>
                <ul className="mb-6 flex flex-col gap-2">
                  {warehouses.map((w) => (
                    <li
                      key={w.id}
                      className="rounded-[0.625rem] bg-white/[0.03] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                    >
                      <div className="flex flex-wrap items-center gap-3 px-2">
                        <span className="min-w-0 flex-1 truncate text-ink">
                          {w.name}
                          <span className="block text-xs text-mute">
                            {w.category ? CATEGORY_LABELS[w.category] : 'Sans catégorie'}
                          </span>
                        </span>
                        {w.discordChannelId ? (
                          <Badge tone="ok">Salon lié</Badge>
                        ) : (
                          <Badge>Pas de salon</Badge>
                        )}
                        <form action={deleteWarehouse}>
                          <input type="hidden" name="id" value={w.id} />
                          <button type="submit" className={dangerButtonClass}>
                            Supprimer
                          </button>
                        </form>
                      </div>
                      <Disclosure summary="Modifier">
                        <ActionForm
                          action={saveWarehouse}
                          submit="Enregistrer"
                          reset={false}
                          variant="ghost"
                        >
                          <input type="hidden" name="id" value={w.id} />
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Nom">
                              <input
                                name="name"
                                required
                                maxLength={60}
                                defaultValue={w.name}
                                className={inputClass}
                              />
                            </Field>
                            <Field label="Identifiant du salon registre">
                              <input
                                name="discordChannelId"
                                inputMode="numeric"
                                defaultValue={w.discordChannelId ?? ''}
                                className={inputClass}
                              />
                            </Field>
                            <Field label="Catégorie">
                              <Select
                                name="category"
                                options={warehouseCategoryOptions}
                                placeholder="Devinée du salon"
                                defaultValue={w.category ?? ''}
                              />
                            </Field>
                            <Field label="Photo du coffre (10 Mo au plus)">
                              <input
                                name="photo"
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className={fileInputClass}
                              />
                            </Field>
                          </div>
                        </ActionForm>
                      </Disclosure>
                    </li>
                  ))}
                </ul>
                <ActionForm
                  action={saveWarehouse}
                  submit="Ajouter l’entrepôt"
                  success="Entrepôt ajouté."
                  variant="ghost"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nouvel entrepôt">
                      <input
                        name="name"
                        required
                        maxLength={60}
                        placeholder="Entrepôt 1t"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Identifiant du salon registre (facultatif)">
                      <input name="discordChannelId" inputMode="numeric" className={inputClass} />
                    </Field>
                    <Field label="Catégorie">
                      <Select
                        name="category"
                        options={warehouseCategoryOptions}
                        placeholder="Devinée du salon"
                      />
                    </Field>
                    <Field label="Photo du coffre (facultatif, 10 Mo au plus)">
                      <input
                        name="photo"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className={fileInputClass}
                      />
                    </Field>
                  </div>
                </ActionForm>
              </div>
            </details>
          )}
        </>
      )}

      {view === 'mouvements' && (
        <Section title="Derniers mouvements">
          {recent.length === 0 ? (
            <Empty>Aucun mouvement enregistré.</Empty>
          ) : (
            <Table head={['Quand', 'Qui', 'Mouvement', 'Entrepôt', '']} minWidth={560}>
              {recent.map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap tabular-nums text-mute">
                    {formatDateTime(m.at)}
                  </td>
                  <td className="text-ink">{m.actorName}</td>
                  <td>
                    <span
                      className={
                        m.kind === 'WITHDRAW'
                          ? 'text-danger'
                          : m.kind === 'DEPOSIT'
                            ? 'text-ok'
                            : 'text-accent/90'
                      }
                    >
                      {MOVEMENT_LABELS[m.kind]}
                    </span>{' '}
                    <span className="tabular-nums">
                      {m.kind === 'ADJUST' && m.quantity > 0 ? '+' : ''}
                      {count(m.quantity)}x
                    </span>{' '}
                    {m.item.name}
                    {m.source === 'MANUAL' && (
                      <span className="text-xs text-mute"> · à la main</span>
                    )}
                  </td>
                  <td className="text-mute">{m.warehouse.name}</td>
                  <td className="w-0">
                    {manage && (
                      <form action={deleteMovement}>
                        <input type="hidden" name="id" value={m.id} />
                        <button
                          type="submit"
                          aria-label="Supprimer ce mouvement"
                          className={dangerButtonClass}
                        >
                          Supprimer
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Section>
      )}

      {manage && view === 'saisie' && (
        <Section title="Ajouter à la main">
          <Help>
            Pour un retrait ou dépôt que le bot n’a pas vu. Pour recompter un entrepôt, utilise
            l’inventaire : tu indiques ce qu’il y a vraiment, l’écart est corrigé tout seul.
          </Help>
          <div className="grid gap-6 xl:grid-cols-2">
            <ActionForm
              action={addMovement}
              title="Mouvement manqué par le bot"
              submit="Ajouter le mouvement"
              success="Mouvement ajouté."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Membre">
                  <Select
                    name="memberId"
                    required
                    placeholder="—"
                    options={members.map((m) => ({ value: m.id, label: m.rpName }))}
                  />
                </Field>
                <Field label="Mouvement">
                  <Select
                    name="kind"
                    options={[
                      { value: 'WITHDRAW', label: 'A retiré' },
                      { value: 'DEPOSIT', label: 'A déposé' },
                    ]}
                  />
                </Field>
                <Field label="Quantité">
                  <input name="quantity" type="number" min={1} required className={inputClass} />
                </Field>
                <Field label="Objet">
                  <Select name="itemId" required placeholder="—" options={itemOptions} />
                </Field>
                <Field label="Entrepôt">
                  <Select name="warehouseId" required placeholder="—" options={warehouseOptions} />
                </Field>
                <Field label="Quand">
                  <input
                    name="at"
                    type="datetime-local"
                    defaultValue={toParisInput(new Date())}
                    className={inputClass}
                  />
                </Field>
              </div>
            </ActionForm>
            <ActionForm
              action={setInventory}
              title="Inventaire (recompter)"
              submit="Corriger le stock"
              success="Stock corrigé."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Entrepôt">
                  <Select name="warehouseId" required placeholder="—" options={warehouseOptions} />
                </Field>
                <Field label="Objet">
                  <Select name="itemId" required placeholder="—" options={itemOptions} />
                </Field>
                <Field label="Quantité réellement présente">
                  <input name="count" type="number" min={0} required className={inputClass} />
                </Field>
              </div>
            </ActionForm>
          </div>
        </Section>
      )}

      {manage && view === 'catalogue' && (
        <Section
          title="Catalogue"
          action={<span className="text-xs tabular-nums text-mute">{allItems.length}</span>}
        >
          <Help>Un objet inconnu lu dans un registre est ajouté tout seul dans « Divers ».</Help>
          {/* Une liste par catégorie ; l'ajout se fait en bas en choisissant la catégorie. */}
          {(Object.keys(CATEGORY_LABELS) as ItemCategoryKey[]).map((category) => {
            const inCategory = allItems.filter((i) => i.category === category);
            if (inCategory.length === 0) return null;
            return (
              <div key={category} className="mb-8">
                <h3 className="mb-3 flex items-baseline justify-between border-b border-line pb-2 font-didone text-[1.3rem]">
                  {CATEGORY_LABELS[category]}
                  <span className="font-gestion text-xs tabular-nums text-mute">
                    {inCategory.length}
                    {isWeaponCategory(category) && ' · suivies dans Armes'}
                  </span>
                </h3>
                <ul className="flex flex-col gap-2">
                  {inCategory.map((item) => (
                    <li key={item.id} className=" bg-ground/40 p-2 border border-line">
                      <div className="flex flex-wrap items-center gap-3 px-2">
                        <span className="min-w-0 flex-1 truncate text-ink">{item.name}</span>
                        <form action={deleteItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <button type="submit" className={dangerButtonClass}>
                            Supprimer
                          </button>
                        </form>
                      </div>
                      <Disclosure summary="Modifier">
                        <ActionForm
                          action={saveItem}
                          submit="Enregistrer"
                          reset={false}
                          variant="ghost"
                        >
                          <ItemFields item={item} />
                        </ActionForm>
                      </Disclosure>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <ActionForm
            action={saveItem}
            submit="Ajouter l’objet"
            success="Objet ajouté."
            variant="ghost"
          >
            <ItemFields />
          </ActionForm>
        </Section>
      )}
    </>
  );
}
