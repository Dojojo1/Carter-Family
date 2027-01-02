import { deleteWarehouse, saveWarehouse } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Disclosure, Field, Help, Select } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { fileInputClass, inputClass } from '@/components/gestion/styles';
import { CATEGORY_LABELS, WAREHOUSE_CATEGORIES } from '@/config/management-labels';
import type { Warehouse } from '@/server/stock';
import { imageUrl } from '@/utils/image-url';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

const categoryOptions = WAREHOUSE_CATEGORIES.map((key) => ({
  value: key,
  label: CATEGORY_LABELS[key],
}));

/** Onglet « Gérer les coffres » : ajouter, modifier ou supprimer les coffres et leur salon registre. */
type Grade = { id: string; name: string };

export function ManageSafes({ warehouses, grades }: { warehouses: Warehouse[]; grades: Grade[] }) {
  return (
    <Section
      title="Gérer les coffres"
      action={<span className="tabular-nums">{warehouses.length}</span>}
    >
      <Help>
        Chaque entrepôt a son salon registre sur Discord ; un salon « entrepot-… » ou « logs_… »
        crée son coffre tout seul. Pour l’identifiant : clic droit sur le salon, « Copier
        l’identifiant » (mode développeur de Discord activé). Sans catégorie choisie, elle est
        devinée du nom du salon (« entrepot-drogue-01 » : Drogue).
      </Help>
      <ul className="mb-6 flex flex-col gap-2">
        {warehouses.map((w) => (
          <Removable
            action={deleteWarehouse}
            key={w.id}
            className="rounded-[0.625rem] bg-white/[0.03] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
          >
            <div className="flex flex-wrap items-center gap-3 px-2">
              {w.imageId && (
                <a href={imageUrl(w.imageId)} data-zoom="coffres" className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                  <img
                    src={imageUrl(w.imageId)}
                    alt={`Photo du coffre ${w.name}`}
                    className="h-14 w-24 rounded-[0.5rem] object-cover outline outline-1 -outline-offset-1 outline-white/10"
                  />
                </a>
              )}
              <span className="min-w-0 flex-1 truncate text-ink">
                {w.name}
                <span className="block text-xs text-mute">
                  {w.category ? CATEGORY_LABELS[w.category] : 'Sans catégorie'}
                </span>
              </span>
              {w.allowedGradeIds.length > 0 && <Badge>Réservé</Badge>}
              {w.discordChannelId ? (
                <Badge tone="ok">Salon lié</Badge>
              ) : (
                <Badge>Pas de salon</Badge>
              )}
              <RemoveButton id={w.id} />
            </div>
            <Disclosure summary="Modifier">
              <ActionForm action={saveWarehouse} submit="Enregistrer" reset={false} variant="ghost">
                <input type="hidden" name="id" value={w.id} />
                <WarehouseFields warehouse={w} grades={grades} />
              </ActionForm>
            </Disclosure>
          </Removable>
        ))}
      </ul>
      <ActionForm
        action={saveWarehouse}
        submit="Ajouter l’entrepôt"
        success="Entrepôt ajouté."
        variant="ghost"
      >
        <WarehouseFields grades={grades} />
      </ActionForm>
    </Section>
  );
}

/** Champs d'un coffre : vides pour en ajouter un, remplis pour le modifier. */
function WarehouseFields({ warehouse, grades }: { warehouse?: Warehouse; grades: Grade[] }) {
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
      {grades.length > 0 && (
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[0.68rem] uppercase tracking-[0.2em] text-mute">
            Visible par (rien coché : tout le monde)
          </legend>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {grades.map((g) => (
              <label
                key={g.id}
                className="flex h-10 cursor-pointer items-center gap-2.5 text-sm text-ink"
              >
                <input
                  name="allowedGradeIds"
                  type="checkbox"
                  value={g.id}
                  defaultChecked={warehouse?.allowedGradeIds.includes(g.id)}
                  className="size-[1.125rem] accent-accent"
                />
                {g.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
