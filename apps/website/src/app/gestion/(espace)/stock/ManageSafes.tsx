import { deleteWarehouse, saveWarehouse } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Disclosure, Field, Help, Select } from '@/components/gestion/bits';
import { dangerButtonClass, fileInputClass, inputClass } from '@/components/gestion/styles';
import { CATEGORY_LABELS, WAREHOUSE_CATEGORIES } from '@/config/management-labels';
import type { Warehouse } from '@/server/stock';

const categoryOptions = WAREHOUSE_CATEGORIES.map((key) => ({
  value: key,
  label: CATEGORY_LABELS[key],
}));

/** Ajouter, modifier ou supprimer les coffres et leur salon registre. */
export function ManageSafes({ warehouses }: { warehouses: Warehouse[] }) {
  return (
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
          Chaque entrepôt a son salon registre sur Discord. Pour l’identifiant : clic droit sur le
          salon, « Copier l’identifiant » (mode développeur de Discord activé). Sans catégorie
          choisie, elle est devinée du nom du salon (« entrepot-drogue-01 » : Drogue).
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
                  <WarehouseFields warehouse={w} />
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
          <WarehouseFields />
        </ActionForm>
      </div>
    </details>
  );
}

/** Champs d'un coffre : vides pour en ajouter un, remplis pour le modifier. */
function WarehouseFields({ warehouse }: { warehouse?: Warehouse }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={warehouse ? 'Nom' : 'Nouvel entrepôt'}>
        <input
          name="name"
          required
          maxLength={60}
          defaultValue={warehouse?.name}
          placeholder={warehouse ? undefined : 'Entrepôt 1t'}
          className={inputClass}
        />
      </Field>
      <Field
        label={
          warehouse ? 'Identifiant du salon registre' : 'Identifiant du salon registre (facultatif)'
        }
      >
        <input
          name="discordChannelId"
          inputMode="numeric"
          defaultValue={warehouse?.discordChannelId ?? ''}
          className={inputClass}
        />
      </Field>
      <Field label="Catégorie">
        <Select
          name="category"
          options={categoryOptions}
          placeholder="Devinée du salon"
          defaultValue={warehouse?.category ?? ''}
        />
      </Field>
      <Field
        label={
          warehouse
            ? 'Photo du coffre (10 Mo au plus)'
            : 'Photo du coffre (facultatif, 10 Mo au plus)'
        }
      >
        <input
          name="photo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className={fileInputClass}
        />
      </Field>
    </div>
  );
}
