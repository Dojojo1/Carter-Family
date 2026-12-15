import { CATEGORY_LABELS, WAREHOUSE_CATEGORIES } from '@/config/management-labels';
import type { Item, Warehouse } from '@/server/stock';

/** Coffres rangés par catégorie (ADR 0013), ceux sans catégorie à la fin ; groupes vides omis. */
export function safeGroups(warehouses: Warehouse[]) {
  return [...WAREHOUSE_CATEGORIES, null]
    .map((category) => ({
      category,
      safes: warehouses.filter((w) => (w.category ?? null) === category),
    }))
    .filter((group) => group.safes.length > 0);
}

export const groupLabel = (category: Warehouse['category']) =>
  category ? CATEGORY_LABELS[category] : 'Sans catégorie';

/** Première cellule d'une ligne d'objet : son nom, et sa catégorie dessous. */
export function ItemCell({ item }: { item: Pick<Item, 'name' | 'category'> }) {
  return (
    <th scope="row" className="text-left font-normal">
      <span className="text-ink">{item.name}</span>
      <span className="block text-xs text-mute">{CATEGORY_LABELS[item.category]}</span>
    </th>
  );
}
