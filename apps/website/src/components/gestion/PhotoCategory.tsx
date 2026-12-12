'use client';

import { setPhotoCategory } from '@/app/gestion/photo-actions';
import { inputClass } from './styles';
import { cn } from '@/utils/cn';

/** Filtre d'une photo de la banque : enregistré dès qu'on le change. */
export function PhotoCategory({
  id,
  value,
  categories,
}: {
  id: string;
  value: string | null;
  categories: { id: string; name: string }[];
}) {
  return (
    <form action={setPhotoCategory}>
      <input type="hidden" name="id" value={id} />
      <select
        name="categoryId"
        defaultValue={value ?? ''}
        aria-label="Filtre de la photo"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={cn(inputClass, 'h-9 text-[0.85rem]')}
      >
        <option value="">Sans filtre</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </form>
  );
}
