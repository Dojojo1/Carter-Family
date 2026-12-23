import { deleteItem, mergeItems, saveItem, sortMiscItems } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Field, Help, options, Select } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import {
  CATEGORY_LABELS,
  isWeaponCategory,
  type ItemCategoryKey,
} from '@/config/management-labels';
import type { Item } from '@/server/stock';
import { duplicateItemGroups } from '@/server/item-category';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

/** Tous les objets connus, armes comprises, rangés par catégorie ; l'ajout se fait en bas. */
export function Catalog({ items }: { items: Item[] }) {
  const duplicates = duplicateItemGroups(items);
  return (
    <Section
      title="Catalogue"
      action={<span className="text-xs tabular-nums text-mute">{items.length}</span>}
    >
      <Help>
        Un objet inconnu lu dans un registre est rangé tout seul d’après son nom ; sinon dans la
        catégorie de son coffre, ou « Divers ».
      </Help>
      {duplicates.length > 0 && (
        <div className="mb-8 rounded-[0.625rem] border border-or/40 bg-or/[0.06] p-4">
          <p className="mb-3 text-ink">
            {duplicates.length === 1
              ? 'Un objet est en double'
              : `${duplicates.length} objets sont en double`}{' '}
            :{' '}
            {duplicates
              .map((group) =>
                group.map((i) => `${i.name} (${CATEGORY_LABELS[i.category]})`).join(' et '),
              )
              .join(' · ')}
            .
          </p>
          <ActionForm
            action={mergeItems}
            submit="Réunir les doublons"
            success="Doublons réunis."
            variant="ghost"
            inline
          >
            <Help>
              Garde celui qui est rangé et y reporte les mouvements des autres. Ne supprime pas un
              doublon : ses mouvements partiraient avec lui.
            </Help>
          </ActionForm>
        </div>
      )}
      {/* Une seule liste, titres compris : un objet qui change de catégorie est déplacé par React
          au lieu d'être recréé, donc son « Modifier » reste ouvert. */}
      <ul className="mb-8 flex flex-col gap-2">
        {(Object.keys(CATEGORY_LABELS) as ItemCategoryKey[]).flatMap((category) => {
          const inCategory = items.filter((i) => i.category === category);
          if (inCategory.length === 0) return [];
          return [
            <li key={category} className="mt-6 first:mt-0">
              <h3 className="mb-1 flex items-baseline justify-between border-b border-line pb-2 font-didone text-[1.3rem]">
                {CATEGORY_LABELS[category]}
                <span className="font-gestion text-xs tabular-nums text-mute">
                  {inCategory.length}
                  {isWeaponCategory(category) && ' · suivies dans Armes'}
                </span>
              </h3>
            </li>,
            ...(category === 'MISC'
              ? [
                  <li key="misc-sort" className="mb-2">
                    <ActionForm
                      action={sortMiscItems}
                      submit="Ranger automatiquement"
                      success="Rangés ; ceux qui restent sont à ranger à la main."
                      variant="ghost"
                      inline
                    >
                      <Help>
                        Range chaque objet d’après son nom : comme les objets du même début déjà
                        rangés, sinon par mot-clé (cocaïne, munition, pistolet…).
                      </Help>
                    </ActionForm>
                  </li>,
                ]
              : []),
            ...inCategory.map((item) => (
              <Removable
                action={deleteItem}
                key={item.id}
                className=" bg-ground/40 p-2 border border-line"
              >
                <div className="flex flex-wrap items-center gap-3 px-2">
                  <span className="min-w-0 flex-1 truncate text-ink">{item.name}</span>
                  <RemoveButton id={item.id} />
                </div>
                <Disclosure summary="Modifier">
                  <ActionForm action={saveItem} submit="Enregistrer" reset={false} variant="ghost">
                    <ItemFields item={item} />
                  </ActionForm>
                </Disclosure>
              </Removable>
            )),
          ];
        })}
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
