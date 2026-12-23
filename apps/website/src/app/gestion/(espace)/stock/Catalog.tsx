import {
  applyItemChecks,
  checkItem,
  deleteItem,
  mergeItems,
  saveItem,
  sortMiscItemsNow,
} from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Field, Help, options, Select } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { ghostButtonClass, inputClass } from '@/components/gestion/styles';
import {
  CATEGORY_LABELS,
  isWeaponCategory,
  type ItemCategoryKey,
} from '@/config/management-labels';
import Link from 'next/link';
import type { Item } from '@/server/stock';
import { cn } from '@/utils/cn';
import { duplicateItemGroups, itemsToCheck } from '@/server/item-category';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

/** Les objets connus hors armes (onglet Armes) : une catégorie à la fois ; l'ajout se fait en bas. */
export function Catalog({ items, category }: { items: Item[]; category?: string | undefined }) {
  const duplicates = duplicateItemGroups(items);
  const checks = itemsToCheck(items);
  // Une catégorie à la fois : celle demandée, sinon la première qui a des objets.
  // les armes ont leur onglet (Armes) : pas ici
  const categories = (Object.keys(CATEGORY_LABELS) as ItemCategoryKey[])
    .filter((key) => !isWeaponCategory(key))
    .map((key) => ({ key, count: items.filter((i) => i.category === key).length }))
    .filter(({ count }) => count > 0);
  const shown = categories.find(({ key }) => key === category)?.key ?? categories[0]?.key;
  return (
    <Section
      title="Catalogue"
      action={
        <span className="text-xs tabular-nums text-mute">
          {categories.reduce((sum, { count }) => sum + count, 0)}
        </span>
      }
    >
      <Help>
        Un objet inconnu lu dans un registre est rangé tout seul d’après son nom, sinon dans «
        Divers ».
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
      {checks.length > 0 && (
        <div className="mb-8 rounded-[0.625rem] border border-line p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink">
              À vérifier <span className="tabular-nums text-mute">· {checks.length}</span>
            </p>
            <ActionForm
              action={applyItemChecks}
              submit="Tout mettre comme proposé"
              success="Catégories corrigées."
              variant="ghost"
              inline
            >
              {null}
            </ActionForm>
          </div>
          <Help>
            Rangés par le bot dans une catégorie que leur nom ne confirme pas. « C’est bon » garde
            la catégorie.
          </Help>
          <ul className="flex flex-col divide-y divide-line">
            {checks.map(({ item, suggestion }) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="min-w-0 flex-1 text-ink">
                  {item.name}
                  <span className="block text-xs text-mute">
                    {CATEGORY_LABELS[item.category]} → {CATEGORY_LABELS[suggestion]}
                  </span>
                </span>
                <form action={checkItem} className="flex gap-2">
                  <input type="hidden" name="id" value={item.id} />
                  <button
                    name="category"
                    value={suggestion}
                    className={cn(ghostButtonClass, 'h-9 px-4 text-[0.7rem]')}
                  >
                    Mettre dans {CATEGORY_LABELS[suggestion]}
                  </button>
                  <button className={cn(ghostButtonClass, 'h-9 px-4 text-[0.7rem]')}>
                    C’est bon
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
      <nav aria-label="Catégories du catalogue" className="mb-6 flex flex-wrap gap-2">
        {categories.map(({ key, count }) => (
          <Link
            key={key}
            href={`/gestion/stock?vue=catalogue&categorie=${key}`}
            scroll={false}
            aria-current={key === shown ? 'page' : undefined}
            className={cn(
              'flex h-10 items-center gap-2 rounded-full px-4 text-sm transition-[color,background-color,box-shadow] duration-200',
              key === shown
                ? 'bg-white/10 text-ink shadow-[inset_0_0_0_1px_rgba(216,180,106,0.6)]'
                : 'bg-white/[0.03] text-mute shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:text-ink',
            )}
          >
            {CATEGORY_LABELS[key]}
            <span className="text-[0.72rem] tabular-nums opacity-70">{count}</span>
          </Link>
        ))}
      </nav>
      {shown === 'MISC' && (
        <div className="mb-4">
          <ActionForm
            action={sortMiscItemsNow}
            submit="Ranger automatiquement"
            success="Rangés ; ceux qui restent sont à ranger à la main."
            variant="ghost"
            inline
          >
            <Help>
              Range chaque objet d’après son nom : comme les objets du même début déjà rangés, sinon
              par mot-clé (cocaïne, munition, pistolet…).
            </Help>
          </ActionForm>
        </div>
      )}
      <ul className="mb-8 flex flex-col gap-2">
        {items
          .filter((item) => item.category === shown)
          .map((item) => (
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
          ))}
      </ul>
      <ActionForm
        action={saveItem}
        submit="Ajouter l’objet"
        success="Objet ajouté."
        variant="ghost"
      >
        <ItemFields category={shown ?? 'MISC'} />
      </ActionForm>
    </Section>
  );
}

/** Champs d'un objet : vides pour en ajouter un, remplis pour le modifier. */
function ItemFields({ item, category }: { item?: Item; category?: ItemCategoryKey }) {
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
          defaultValue={item?.category ?? category ?? 'MISC'}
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
