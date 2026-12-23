import Link from 'next/link';
import { recountWarehouse, setWarehousePhoto } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Empty, Help, Table } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { fileInputClass, inputClass } from '@/components/gestion/styles';
import { CATEGORY_LABELS, count } from '@/config/management-labels';
import type { Item, Stock, Warehouse } from '@/server/stock';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';
import { groupLabel, ItemCell, safeGroups } from './parts';

/** Vue par coffre : choix du coffre, son contenu, sa photo, son recomptage. */
export function SafesView({
  items,
  warehouses,
  stock,
  selected,
  manage,
}: {
  items: Item[];
  warehouses: Warehouse[];
  stock: Stock;
  selected: string | undefined;
  manage: boolean;
}) {
  const objectsIn = (id: string) => items.filter((i) => stock.at(id, i.id) !== 0);
  // Le coffre choisi, sinon le premier qui contient quelque chose.
  const safe =
    warehouses.find((w) => w.id === selected) ??
    warehouses.find((w) => objectsIn(w.id).length > 0) ??
    warehouses[0];

  return (
    <>
      {warehouses.length === 0 ? (
        <Empty>
          Aucun coffre pour l’instant.
          {manage && ' Ajoute-les dans l’onglet « Gérer les coffres ».'}
        </Empty>
      ) : (
        <nav aria-label="Choisir un coffre" className="-mt-2 flex flex-col gap-5">
          {safeGroups(warehouses).map(({ category, safes }) => (
            <div key={category ?? 'none'}>
              <p className="mb-2 text-[0.68rem] uppercase tracking-[0.2em] text-mute">
                {groupLabel(category)}
              </p>
              <ul className="flex flex-wrap gap-2">
                {safes.map((w) => (
                  <li
                    key={w.id}
                    className={cn(
                      'flex h-14 items-center rounded-[0.75rem] text-sm transition-[color,background-color,box-shadow] duration-200',
                      w.id === safe?.id
                        ? 'bg-white/10 text-ink shadow-[inset_0_0_0_1px_rgba(216,180,106,0.6)]'
                        : 'bg-white/[0.03] text-mute shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:text-ink',
                    )}
                  >
                    {w.imageId ? (
                      <a
                        href={imageUrl(w.imageId)}
                        data-zoom="coffres"
                        aria-label={`Agrandir la photo du coffre ${w.name}`}
                        className="ml-1.5 shrink-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                        <img
                          src={imageUrl(w.imageId)}
                          alt=""
                          className="size-11 rounded-[0.5rem] object-cover"
                        />
                      </a>
                    ) : (
                      <span className="ml-1.5 grid size-11 shrink-0 place-items-center rounded-[0.5rem] bg-white/[0.04] font-didone text-lg text-mute">
                        {w.name.slice(0, 1)}
                      </span>
                    )}
                    <Link
                      href={`/gestion/stock?vue=coffres&coffre=${w.id}`}
                      scroll={false}
                      aria-current={w.id === safe?.id ? 'page' : undefined}
                      className="flex h-full items-center gap-3 pl-3 pr-4"
                    >
                      {w.name}
                      <span className="text-[0.72rem] tabular-nums opacity-70">
                        {objectsIn(w.id).length}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}
      {safe && (
        <SafeContent
          safe={safe}
          items={items}
          stock={stock}
          inSafe={objectsIn(safe.id)}
          manage={manage}
        />
      )}
    </>
  );
}

function SafeContent({
  safe,
  items,
  stock,
  inSafe,
  manage,
}: {
  safe: Warehouse;
  items: Item[];
  stock: Stock;
  inSafe: Item[];
  manage: boolean;
}) {
  // Recomptage : les objets de la catégorie du coffre, et tout ce qui s'y trouve déjà.
  const toRecount = items.filter(
    (i) =>
      (safe.category !== null && i.category === safe.category) || stock.at(safe.id, i.id) !== 0,
  );
  return (
    <Section
      title={
        <span className="flex items-center gap-4">
          {safe.imageId && (
            <a
              href={imageUrl(safe.imageId)}
              data-zoom="coffre"
              aria-label={`Agrandir la photo du coffre ${safe.name}`}
              className="shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
              <img
                src={imageUrl(safe.imageId)}
                alt=""
                className="h-14 w-24 rounded-[0.5rem] object-cover outline outline-1 -outline-offset-1 outline-white/10 transition-[outline-color] duration-150 hover:outline-or"
              />
            </a>
          )}
          {safe.name}
        </span>
      }
      action={
        <span className="text-[0.82rem] tabular-nums text-mute">
          {inSafe.length} objet{inSafe.length > 1 ? 's' : ''}
        </span>
      }
    >
      {manage && (
        <div className="mb-6" key={`photo-${safe.id}`}>
          <Disclosure
            summary={safe.imageId ? 'Changer la photo' : 'Ajouter une photo de l’emplacement'}
          >
            <ActionForm
              action={setWarehousePhoto}
              submit="Enregistrer la photo"
              success="Photo enregistrée."
              variant="ghost"
              inline
            >
              <input type="hidden" name="warehouseId" value={safe.id} />
              <input
                name="photo"
                type="file"
                required
                accept="image/png,image/jpeg,image/webp"
                aria-label="Photo de l’emplacement (PNG, JPEG ou WebP, 10 Mo au plus)"
                className={fileInputClass}
              />
            </ActionForm>
          </Disclosure>
        </div>
      )}
      {inSafe.length === 0 ? (
        <Empty>Ce coffre est vide.</Empty>
      ) : (
        <Table head={['Objet', 'Dans ce coffre', 'Sur le total']} minWidth={480}>
          {inSafe.map((item) => (
            <tr key={item.id}>
              <ItemCell item={item} />
              <td className="font-didone text-[1.35rem] tabular-nums">
                {count(stock.at(safe.id, item.id))}
              </td>
              <td className="tabular-nums text-mute">{count(stock.total(item.id))}</td>
            </tr>
          ))}
        </Table>
      )}
      {manage && (
        <div className="mt-6" key={safe.id}>
          <Disclosure summary="Recompter ce coffre">
            <Help>
              Indique ce qu’il y a vraiment dans le coffre : l’écart avec le stock calculé devient
              une correction. Une case laissée telle quelle ne change rien. Une nouvelle ligne
              ajoute l’objet au catalogue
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
                    const now = stock.at(safe.id, item.id);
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
  );
}
