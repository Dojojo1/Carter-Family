import { Badge, Empty, Table } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { count, LEVEL_LABELS } from '@/config/management-labels';
import { stockLevel, type Item, type Stock, type Warehouse } from '@/server/stock';
import { groupLabel, ItemCell, safeGroups } from './parts';

/** Stock général : par catégorie de coffre, ce qu'il y a et où ; puis les objets à zéro. */
export function StockOverview({
  items,
  warehouses,
  stock,
}: {
  items: Item[];
  warehouses: Warehouse[];
  stock: Stock;
}) {
  const groups = safeGroups(warehouses).flatMap(({ category, safes }) => {
    const rows = items
      .map((item) => {
        const where = safes.filter((w) => stock.at(w.id, item.id) > 0);
        const quantity = where.reduce((sum, w) => sum + stock.at(w.id, item.id), 0);
        return { item, quantity, where };
      })
      .filter((row) => row.quantity > 0);
    return rows.length ? [{ category, safes, rows }] : [];
  });
  const empty = items.filter(
    (i) => stock.total(i.id) <= 0 && (i.urgentBelow !== null || i.okUpTo !== null),
  );

  return (
    <>
      {groups.length === 0 && empty.length === 0 && (
        <Section title="Stock général">
          <Empty>
            Aucun stock pour l’instant. Dès que le bot lira les salons registre de tes entrepôts,
            chaque retrait et dépôt viendra remplir ce tableau.
          </Empty>
        </Section>
      )}
      {groups.map(({ category, safes, rows }) => (
        <Section
          key={category ?? 'none'}
          title={groupLabel(category)}
          action={
            <span className="tabular-nums">
              {safes.length} coffre{safes.length > 1 ? 's' : ''}
            </span>
          }
        >
          <Table head={['Objet', 'Ici', 'Où', 'Niveau (total)']}>
            {rows.map(({ item, quantity, where }) => {
              const level = stockLevel(stock.total(item.id), item);
              return (
                <tr key={item.id}>
                  <ItemCell item={item} />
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
  );
}
