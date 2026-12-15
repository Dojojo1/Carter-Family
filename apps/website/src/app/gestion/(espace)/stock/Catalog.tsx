import { deleteItem, saveItem } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Field, Help, options, Select } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import {
  CATEGORY_LABELS,
  isWeaponCategory,
  type ItemCategoryKey,
} from '@/config/management-labels';
import type { Item } from '@/server/stock';

/** Tous les objets connus, armes comprises, rangés par catégorie ; l'ajout se fait en bas. */
export function Catalog({ items }: { items: Item[] }) {
  return (
    <Section
      title="Catalogue"
      action={<span className="text-xs tabular-nums text-mute">{items.length}</span>}
    >
      <Help>Un objet inconnu lu dans un registre est ajouté tout seul dans « Divers ».</Help>
      {(Object.keys(CATEGORY_LABELS) as ItemCategoryKey[]).map((category) => {
        const inCategory = items.filter((i) => i.category === category);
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
  );
}

/** Champs d'un objet : vides pour en ajouter un, remplis pour le modifier. */
function ItemFields({ item }: { item?: Item }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {item && <input type="hidden" name="id" value={item.id} />}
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
