import type { Metadata } from 'next';
import { SubNav } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { isWeaponCategory } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { readStock, stockLevel } from '@/server/stock';
import { visibleWarehouses } from '@/server/warehouse-access';
import { Catalog } from './Catalog';
import { ManualEntry } from './ManualEntry';
import { MovementsView } from './MovementsView';
import { ManageSafes } from './ManageSafes';
import { SafesView } from './SafesView';
import { StockAlerts } from './StockAlerts';
import { StockOverview } from './StockOverview';

export const metadata: Metadata = { title: 'Stock' };

const VIEWS = [
  'stock',
  'alertes',
  'coffres',
  'mouvements',
  'saisie',
  'catalogue',
  'gerer-coffres',
] as const;
/** Vues ouvertes à qui voit le stock ; les autres demandent de le gérer. */
const READ_VIEWS: readonly string[] = ['stock', 'alertes', 'coffres', 'mouvements'];

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; coffre?: string; categorie?: string }>;
}) {
  const account = await requireAccount('stock.view');
  const manage = can(account, 'stock.manage');
  const { vue: asked, coffre, categorie } = await searchParams;
  const view = VIEWS.find((v) => v === asked && (manage || READ_VIEWS.includes(v))) ?? 'stock';
  const prisma = requireDatabase();

  const [allItems, warehouses, stock, grades] = await Promise.all([
    prisma.item.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] }),
    // coffres réservés à d'autres grades : ni eux ni leur stock (ADR 0032)
    prisma.warehouse.findMany({ where: visibleWarehouses(account), orderBy: { name: 'asc' } }),
    readStock(prisma, visibleWarehouses(account)),
    manage && view === 'gerer-coffres'
      ? prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true, name: true } })
      : [],
  ]);
  // Les armes ont leur onglet : le stock ne compte que le reste.
  const items = allItems.filter((i) => !isWeaponCategory(i.category));
  const urgent = items.filter((i) => stockLevel(stock.total(i.id), i) === 'urgent');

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
                {
                  key: 'catalogue',
                  label: 'Catalogue',
                  count: items.length,
                },
                { key: 'gerer-coffres', label: 'Gérer les coffres' },
              ]
            : []),
        ]}
      />

      {view === 'stock' && <StockOverview items={items} warehouses={warehouses} stock={stock} />}
      {view === 'alertes' && (
        <StockAlerts
          items={items}
          urgent={urgent}
          warehouses={warehouses}
          stock={stock}
          manage={manage}
        />
      )}
      {view === 'coffres' && (
        <SafesView
          items={items}
          warehouses={warehouses}
          stock={stock}
          selected={coffre}
          manage={manage}
        />
      )}
      {view === 'mouvements' && <MovementsView manage={manage} viewer={account} />}
      {view === 'saisie' && <ManualEntry items={items} warehouses={warehouses} />}
      {view === 'catalogue' && <Catalog items={allItems} category={categorie} />}
      {view === 'gerer-coffres' && <ManageSafes warehouses={warehouses} grades={grades} />}
    </>
  );
}
