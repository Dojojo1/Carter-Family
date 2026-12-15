import { setThreshold } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Empty, Help, Table } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { CATEGORY_LABELS, count } from '@/config/management-labels';
import type { Item, Stock, Warehouse } from '@/server/stock';
import { cn } from '@/utils/cn';
import { ItemCell } from './parts';

/** Objets sous leur seuil urgent ; et, pour qui gère le stock, le réglage de ces seuils. */
export function StockAlerts({
  items,
  urgent,
  warehouses,
  stock,
  manage,
}: {
  items: Item[];
  urgent: Item[];
  warehouses: Warehouse[];
  stock: Stock;
  manage: boolean;
}) {
  return (
    <>
      <Section title="Alertes">
        {urgent.length === 0 ? (
          <Empty>
            Aucune alerte. Un objet arrive ici quand son stock passe sous son seuil urgent, réglé
            dans le Catalogue.
          </Empty>
        ) : (
          <Table head={['Objet', 'Reste', 'Seuil urgent', 'Où']}>
            {urgent.map((item) => (
              <tr key={item.id}>
                <ItemCell item={item} />
                <td className="font-didone text-[1.35rem] tabular-nums text-danger">
                  {count(stock.total(item.id))}
                </td>
                <td className="tabular-nums text-mute">
                  {item.urgentBelow === null ? '—' : `sous ${count(item.urgentBelow)}`}
                </td>
                <td className="text-[0.85rem] text-mute">
                  {warehouses
                    .filter((w) => stock.at(w.id, item.id) > 0)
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
            Un objet passe en alerte quand le total de tous les coffres descend sous son seuil min.
            Vide = pas d’alerte.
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
                    {CATEGORY_LABELS[item.category]} · {count(stock.total(item.id))} en stock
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
  );
}
