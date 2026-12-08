import type { Metadata } from 'next';
import {
  addMovement,
  deleteItem,
  deleteMovement,
  deleteWarehouse,
  saveItem,
  saveWarehouse,
  setInventory,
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
  Stat,
  StatGrid,
  Table,
} from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import {
  CATEGORY_LABELS,
  count,
  dollars,
  LEVEL_LABELS,
  MOVEMENT_LABELS,
  RULE_HELP,
  RULE_LABELS,
} from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { balances, stockByWarehouse, stockLevel } from '@/server/stock';
import { formatDateTime, toParisInput, weekRange } from '@/server/week';

export const metadata: Metadata = { title: 'Stock' };

type ItemValues = {
  id?: string;
  name?: string;
  category?: string;
  rule?: string;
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
      <Field label="Règle">
        <Select name="rule" options={options(RULE_LABELS)} defaultValue={item?.rule ?? 'JUSTIFY'} />
      </Field>
      <Field label="Urgent sous (total)">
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

export default async function StockPage() {
  const account = await requireAccount('stock.view');
  const manage = can(account, 'stock.manage');
  const prisma = requireDatabase();
  const week = weekRange();

  const [items, warehouses, members, stock, recent, weekMoves, inHands] = await Promise.all([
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
    prisma.movement.groupBy({
      by: ['kind'],
      where: { at: { gte: week.start, lt: week.end }, kind: { in: ['WITHDRAW', 'DEPOSIT'] } },
      _sum: { quantity: true },
    }),
    balances(prisma),
  ]);

  const totals = new Map<string, number>();
  for (const byItem of stock.values())
    for (const [itemId, qty] of byItem) totals.set(itemId, (totals.get(itemId) ?? 0) + qty);
  const urgent = items.filter((i) => stockLevel(totals.get(i.id) ?? 0, i) === 'urgent');
  const circulating = inHands.reduce((sum, r) => sum + Math.max(0, r.unexplained), 0);
  const stockValue = items.reduce(
    (sum, i) => sum + Math.max(0, totals.get(i.id) ?? 0) * i.unitPrice,
    0,
  );
  const weekOut = weekMoves.find((g) => g.kind === 'WITHDRAW')?._sum.quantity ?? 0;
  const weekIn = weekMoves.find((g) => g.kind === 'DEPOSIT')?._sum.quantity ?? 0;
  const shownItems = items.filter(
    (i) => totals.has(i.id) || i.urgentBelow !== null || i.okUpTo !== null,
  );
  const itemOptions = items.map((i) => ({ value: i.id, label: i.name }));
  const warehouseOptions = warehouses.map((w) => ({ value: w.id, label: w.name }));

  return (
    <>
      <PageHero photos={[managementBanners.coffre]} title="Stock">
        Ce qu’il y a dans chaque entrepôt, calculé tout seul à partir des registres Discord.
      </PageHero>

      <StatGrid>
        <Stat
          label="Alertes urgentes"
          value={urgent.length}
          tone={urgent.length ? 'bad' : undefined}
          note={
            urgent
              .slice(0, 3)
              .map((i) => i.name)
              .join(', ') || 'Rien à signaler'
          }
        />
        <Stat
          label="En circulation"
          value={count(circulating)}
          note="Pris et pas encore expliqués"
        />
        <Stat
          label="Cette semaine"
          value={`−${count(weekOut)} / +${count(weekIn)}`}
          note="Retirés / déposés"
        />
        <Stat label="Valeur du stock" value={dollars(stockValue)} note="Selon les prix moyens" />
      </StatGrid>

      <Section title="Stock par entrepôt">
        {shownItems.length === 0 ? (
          <Empty>
            Aucun stock pour l’instant. Dès que le bot lira les salons registre de tes entrepôts,
            chaque retrait et dépôt viendra remplir ce tableau.
          </Empty>
        ) : (
          <Table head={['Objet', ...warehouses.map((w) => w.name), 'Total', 'Niveau']}>
            {shownItems.map((item) => {
              const total = totals.get(item.id) ?? 0;
              const level = stockLevel(total, item);
              return (
                <tr key={item.id}>
                  <th scope="row" className="text-left font-normal">
                    <span className="text-ivoire">{item.name}</span>
                    <span className="block text-xs text-ivoire/40">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </th>
                  {warehouses.map((w) => (
                    <td key={w.id} className="tabular-nums text-ivoire/75">
                      {count(stock.get(w.id)?.get(item.id) ?? 0)}
                    </td>
                  ))}
                  <td className="font-medium tabular-nums">{count(total)}</td>
                  <td>{level && <Badge tone={level}>{LEVEL_LABELS[level]}</Badge>}</td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>

      <Section title="Derniers mouvements">
        {recent.length === 0 ? (
          <Empty>Aucun mouvement enregistré.</Empty>
        ) : (
          <Table head={['Quand', 'Qui', 'Mouvement', 'Entrepôt', '']} minWidth={560}>
            {recent.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap tabular-nums text-ivoire/55">
                  {formatDateTime(m.at)}
                </td>
                <td className="text-ivoire">{m.actorName}</td>
                <td>
                  <span
                    className={
                      m.kind === 'WITHDRAW'
                        ? 'text-red-300/90'
                        : m.kind === 'DEPOSIT'
                          ? 'text-emerald-300/90'
                          : 'text-amber-200/90'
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
                    <span className="text-xs text-ivoire/35"> · à la main</span>
                  )}
                </td>
                <td className="text-ivoire/60">{m.warehouse.name}</td>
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

      {manage && (
        <>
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
                    <Select
                      name="warehouseId"
                      required
                      placeholder="—"
                      options={warehouseOptions}
                    />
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
                    <Select
                      name="warehouseId"
                      required
                      placeholder="—"
                      options={warehouseOptions}
                    />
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

          <Section
            title="Entrepôts"
            action={
              <span className="text-xs tabular-nums text-ivoire/40">{warehouses.length}</span>
            }
          >
            <Help>
              Chaque entrepôt a son salon registre sur Discord. Pour l’identifiant : clic droit sur
              le salon, « Copier l’identifiant » (mode développeur de Discord activé).
            </Help>
            <ul className="mb-6 flex flex-col gap-2">
              {warehouses.map((w) => (
                <li
                  key={w.id}
                  className="rounded-[14px] bg-noir/40 p-2 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
                >
                  <div className="flex flex-wrap items-center gap-3 px-2">
                    <span className="min-w-0 flex-1 truncate text-ivoire">{w.name}</span>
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
              </div>
            </ActionForm>
          </Section>

          <Section
            title="Catalogue"
            action={<span className="text-xs tabular-nums text-ivoire/40">{items.length}</span>}
          >
            <Help>
              {Object.entries(RULE_LABELS).map(([key, label]) => (
                <span key={key} className="block">
                  <span className="text-ivoire/80">{label}</span> :{' '}
                  {RULE_HELP[key as keyof typeof RULE_HELP]}
                </span>
              ))}
              <span className="mt-2 block">
                Un objet inconnu lu dans un registre est ajouté tout seul dans « Divers ».
              </span>
            </Help>
            <ul className="mb-6 flex flex-col gap-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-[14px] bg-noir/40 p-2 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
                >
                  <div className="flex flex-wrap items-center gap-3 px-2">
                    <span className="min-w-0 flex-1 truncate text-ivoire">{item.name}</span>
                    <span className="text-xs text-ivoire/45">{CATEGORY_LABELS[item.category]}</span>
                    <Badge tone={item.rule === 'CONSUMABLE' ? 'neutral' : 'gold'}>
                      {RULE_LABELS[item.rule]}
                    </Badge>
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
            <ActionForm
              action={saveItem}
              submit="Ajouter l’objet"
              success="Objet ajouté."
              variant="ghost"
            >
              <ItemFields />
            </ActionForm>
          </Section>
        </>
      )}
    </>
  );
}
