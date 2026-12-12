import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { FormState } from '@/app/gestion/actions';
import {
  addToCategory,
  addToTunnel,
  createCategory,
  createPortrait,
  deleteCategory,
  deletePhoto,
  deletePortrait,
  importStarterPhotos,
  moveCategory,
  movePortrait,
  removeFromTunnel,
  renameCategory,
  setPhotoCategory,
  updatePortrait,
  uploadPhotos,
} from '@/app/gestion/photo-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Empty, Field, Help, Select, SubNav } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { PhotoCategory } from '@/components/gestion/PhotoCategory';
import { dangerButtonClass, fileInputClass, inputClass } from '@/components/gestion/styles';
import { imageUrl, MAX_PHOTOS_PER_UPLOAD } from '@/server/photo-bank';
import { cn } from '@/utils/cn';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Photos' };

const ACCEPT = 'image/png,image/jpeg,image/webp';

/** Vignette 4:5 d'une photo de la banque. */
function Thumb({ id }: { id: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- vignette déjà en WebP
    <img
      src={imageUrl(id)}
      alt="Photo de la banque"
      loading="lazy"
      className="aspect-[4/5] w-full object-cover transition-[scale] duration-300 hover:scale-[1.03]"
    />
  );
}

const thumbFrame =
  'block overflow-hidden rounded-[0.5rem] outline outline-1 -outline-offset-1 outline-white/10';
const thumbGrid = 'grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

/** Petit bouton de formulaire (monter, descendre, supprimer), sans JavaScript. */
function RowAction({
  action,
  id,
  dir,
  label,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  dir?: 'up' | 'down';
  label: string;
  children: ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {dir && <input type="hidden" name="dir" value={dir} />}
      <button type="submit" aria-label={label} className={dangerButtonClass}>
        {children}
      </button>
    </form>
  );
}

type BankPhoto = {
  id: string;
  thumbId: string;
  imageId: string;
  categoryId: string | null;
  inTunnel: boolean;
};

/**
 * Un ensemble de photos de la banque (un filtre, la traversée) : ses photos, l'envoi depuis le PC
 * qui les y range directement, et le choix dans le reste de la banque.
 */
function PhotoSet({
  name,
  photos,
  inSet,
  caption,
  hidden,
  remove,
  add,
  note,
}: {
  name: string;
  photos: BankPhoto[];
  inSet: (p: BankPhoto) => boolean;
  /** Légende sous une photo à choisir (son filtre actuel). */
  caption: (p: BankPhoto) => string;
  /** Champs cachés qui rangent les photos envoyées ou cochées dans l'ensemble. */
  hidden: ReactNode;
  remove: (p: BankPhoto) => ReactNode;
  add: (state: FormState, formData: FormData) => Promise<FormState>;
  note?: string;
}) {
  const members = photos.filter(inSet);
  const others = photos.filter((p) => !inSet(p));
  return (
    <>
      <Section title={name}>
        {members.length === 0 ? (
          <Empty>Aucune photo ici pour l’instant : ajoute-en ci-dessous.</Empty>
        ) : (
          <ul className={thumbGrid}>
            {members.map((p) => (
              <li key={p.id} className="flex min-w-0 flex-col gap-2">
                <a
                  href={imageUrl(p.imageId)}
                  target="_blank"
                  rel="noreferrer"
                  className={thumbFrame}
                >
                  <Thumb id={p.thumbId} />
                </a>
                {remove(p)}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Ajouter dans ${name}`}>
        {/* largeur bornée : la droite du cadre reste libre pour les pistes néon */}
        <ActionForm
          action={uploadPhotos}
          submit="Envoyer"
          success="Photos ajoutées."
          inline
          className="sm:max-w-xl"
        >
          {hidden}
          <Field label={`Depuis le PC · ${MAX_PHOTOS_PER_UPLOAD} photos au plus, 16:9 idéalement`}>
            <input
              name="photos"
              type="file"
              accept={ACCEPT}
              multiple
              required
              className={fileInputClass}
            />
          </Field>
        </ActionForm>

        {others.length > 0 && (
          <div className="mt-6 [&>details>summary]:w-fit">
            <Disclosure summary={`Choisir dans la banque · ${others.length} photos`}>
              <ActionForm action={add} submit={`Ranger dans ${name}`} success="Photos rangées.">
                {hidden}
                <Help>Coche les photos à ranger ici.{note ? ` ${note}` : ''}</Help>
                <ul className={thumbGrid}>
                  {others.map((p) => (
                    <li key={p.id} className="flex min-w-0 flex-col gap-2">
                      <label className="relative block cursor-pointer">
                        <input
                          type="checkbox"
                          name="ids"
                          value={p.id}
                          className="peer absolute right-3 top-3 z-10 size-5 cursor-pointer accent-[var(--color-or)]"
                        />
                        <span
                          className={`${thumbFrame} transition-[outline-color] duration-150 peer-checked:outline-2 peer-checked:outline-or peer-focus-visible:outline-2 peer-focus-visible:outline-ink`}
                        >
                          <Thumb id={p.thumbId} />
                        </span>
                      </label>
                      <p className="truncate text-[0.7rem] uppercase tracking-[0.18em] text-mute">
                        {caption(p)}
                      </p>
                    </li>
                  ))}
                </ul>
              </ActionForm>
            </Disclosure>
          </div>
        )}
      </Section>
    </>
  );
}

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  await requireAccount('photos.manage');
  const { vue } = await searchParams;
  const prisma = requireDatabase();
  const [photos, categories, portraits] = await Promise.all([
    prisma.sitePhoto.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, thumbId: true, imageId: true, categoryId: true, inTunnel: true },
    }),
    prisma.galleryCategory.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, _count: { select: { photos: true } } },
    }),
    prisma.portrait.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, role: true, imageId: true },
    }),
  ]);
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));
  // un onglet par filtre de la galerie, entre la banque entière et la gestion des filtres
  const tab = categories.find((c) => c.id === vue);
  const view = tab
    ? tab.id
    : vue === 'filtres' || vue === 'portraits' || vue === 'traversee'
      ? vue
      : 'banque';
  const names = new Map(categories.map((c) => [c.id, c.name] as const));

  return (
    <>
      <PageTitle title="Photos" />

      <SubNav
        clock
        base="/gestion/photos"
        current={tab ? 'banque' : view}
        items={[
          { key: 'banque', label: 'La banque', count: photos.length },
          {
            key: 'traversee',
            label: 'Traversée',
            count: photos.filter((p) => p.inTunnel).length,
          },
          { key: 'filtres', label: 'Filtres de la galerie', count: categories.length },
          { key: 'portraits', label: 'Portraits', count: portraits.length },
        ]}
      />

      {(view === 'banque' || tab) && (
        <nav aria-label="Filtres de la banque" className="g-still flex flex-wrap gap-2">
          {[
            { id: '', name: 'Toutes', count: photos.length },
            ...categories.map((c) => ({ id: c.id, name: c.name, count: c._count.photos })),
          ].map((c) => {
            const active = (tab?.id ?? '') === c.id;
            return (
              <Link
                key={c.id || 'toutes'}
                href={c.id ? `/gestion/photos?vue=${c.id}` : '/gestion/photos'}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.72rem] uppercase tracking-[0.18em] transition-[color,border-color,background-color] duration-150',
                  active
                    ? 'border-or/60 bg-ground/80 text-ink backdrop-blur-sm'
                    : 'border-line bg-ground/70 text-mute backdrop-blur-sm hover:border-mute hover:text-ink',
                )}
              >
                {c.name}
                <span className="font-gestion tabular-nums text-mute">{c.count}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {view === 'banque' && (
        <>
          <Section title="Ajouter des photos">
            <Help>
              Format paysage 16:9, idéalement 3840 × 2160 (2560 × 1440 au moins), envoyées en
              fichier et non par une messagerie qui les compresse. PNG, JPEG ou WebP :{' '}
              {MAX_PHOTOS_PER_UPLOAD} photos et 25 Mo au plus par envoi. Elles sont recompressées
              sur le serveur.
            </Help>
            <ActionForm action={uploadPhotos} submit="Ajouter" success="Photos ajoutées." inline>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Photos">
                  <input
                    name="photos"
                    type="file"
                    accept={ACCEPT}
                    multiple
                    required
                    className={fileInputClass}
                  />
                </Field>
                <Field label="Filtre de la galerie">
                  <Select name="categoryId" options={categoryOptions} placeholder="Sans filtre" />
                </Field>
              </div>
            </ActionForm>
          </Section>

          <Section title="La banque">
            {photos.length === 0 ? (
              <>
                <Empty>
                  La banque est vide : la vitrine montre ses captures d’origine et la gestion ses
                  photos de départ. Tu peux les verser dans la banque pour les trier et les
                  compléter.
                </Empty>
                <ActionForm
                  action={importStarterPhotos}
                  submit="Importer les photos de départ"
                  success="Photos de départ importées."
                  variant="ghost"
                  className="mt-4"
                >
                  {null}
                </ActionForm>
              </>
            ) : (
              <ul className={thumbGrid}>
                {photos.map((p) => (
                  <li key={p.id} className="flex min-w-0 flex-col gap-2">
                    <a
                      href={imageUrl(p.imageId)}
                      target="_blank"
                      rel="noreferrer"
                      className={thumbFrame}
                    >
                      <Thumb id={p.thumbId} />
                    </a>
                    <PhotoCategory id={p.id} value={p.categoryId} categories={categories} />
                    <RowAction action={deletePhoto} id={p.id} label="Supprimer cette photo">
                      Supprimer
                    </RowAction>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </>
      )}

      {tab && (
        <PhotoSet
          name={tab.name}
          photos={photos}
          inSet={(p) => p.categoryId === tab.id}
          caption={(p) => (p.categoryId && names.get(p.categoryId)) ?? 'Sans filtre'}
          hidden={<input type="hidden" name="categoryId" value={tab.id} />}
          remove={(p) => (
            <form action={setPhotoCategory}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="categoryId" value="" />
              <button type="submit" className={dangerButtonClass}>
                Retirer du filtre
              </button>
            </form>
          )}
          add={addToCategory}
          note="Une photo n’a qu’un filtre : prise dans un autre, elle le quitte."
        />
      )}

      {view === 'traversee' && (
        <>
          <Help>
            Les photos du tunnel qui s’ouvre après « Entrer » sur la vitrine : 12 au plus à chaque
            visite (7 sur téléphone), tirées au hasard parmi celles choisies ici. Tant qu’aucune
            n’est choisie, elles sont tirées dans toute la banque. Une photo garde son filtre.
          </Help>
          <PhotoSet
            name="Traversée"
            photos={photos}
            inSet={(p) => p.inTunnel}
            caption={(p) => (p.categoryId && names.get(p.categoryId)) ?? 'Sans filtre'}
            hidden={<input type="hidden" name="tunnel" value="1" />}
            remove={(p) => (
              <RowAction action={removeFromTunnel} id={p.id} label="Retirer de la traversée">
                Retirer de la traversée
              </RowAction>
            )}
            add={addToTunnel}
          />
        </>
      )}

      {view === 'filtres' && (
        <Section title="Filtres de la galerie">
          <Help>
            Les boutons au-dessus de la galerie « Les archives », dans cet ordre, après « Tous ». Un
            filtre sans photo n’apparaît pas sur la vitrine. Supprimer un filtre garde ses photos,
            sans filtre.
          </Help>
          {categories.length === 0 ? (
            <Empty>Aucun filtre : la galerie ne montre que « Tous ».</Empty>
          ) : (
            <ul className="mb-8 border-t border-line">
              {categories.map((c, i) => (
                <li key={c.id} className="border-b border-line py-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <p className="min-w-0 flex-1 font-didone text-[1.25rem] text-ink">
                      {c.name}{' '}
                      <span className="font-gestion text-[0.8rem] tabular-nums text-mute">
                        {c._count.photos} photo{c._count.photos > 1 ? 's' : ''}
                      </span>
                    </p>
                    {i > 0 && (
                      <RowAction
                        action={moveCategory}
                        id={c.id}
                        dir="up"
                        label={`Monter ${c.name}`}
                      >
                        Monter
                      </RowAction>
                    )}
                    {i < categories.length - 1 && (
                      <RowAction
                        action={moveCategory}
                        id={c.id}
                        dir="down"
                        label={`Descendre ${c.name}`}
                      >
                        Descendre
                      </RowAction>
                    )}
                    <RowAction action={deleteCategory} id={c.id} label={`Supprimer ${c.name}`}>
                      Supprimer
                    </RowAction>
                  </div>
                  <Disclosure summary="Renommer">
                    <ActionForm
                      action={renameCategory}
                      submit="Renommer"
                      reset={false}
                      variant="ghost"
                      inline
                    >
                      <input type="hidden" name="id" value={c.id} />
                      <Field label="Nom">
                        <input
                          name="name"
                          defaultValue={c.name}
                          maxLength={40}
                          required
                          className={inputClass}
                        />
                      </Field>
                    </ActionForm>
                  </Disclosure>
                </li>
              ))}
            </ul>
          )}
          <ActionForm
            action={createCategory}
            submit="Ajouter le filtre"
            success="Filtre ajouté."
            inline
          >
            <Field label="Nouveau filtre">
              <input
                name="name"
                maxLength={40}
                required
                placeholder="Ex. Soirées"
                className={inputClass}
              />
            </Field>
          </ActionForm>
        </Section>
      )}

      {view === 'portraits' && (
        <Section title="Portraits">
          <Help>
            Les fiches de la section « La famille » de la vitrine, dans cet ordre. Tant qu’il n’y en
            a aucune, la vitrine garde ses emplacements d’origine. Photo recadrée en 4:5 (portrait).
          </Help>
          {portraits.length === 0 ? (
            <Empty>Aucun portrait pour l’instant.</Empty>
          ) : (
            <ul className="mb-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {portraits.map((p, i) => (
                <li key={p.id} className="flex min-w-0 gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- portrait déjà en WebP */}
                  <img
                    src={imageUrl(p.imageId)}
                    alt={`Portrait de ${p.name}`}
                    loading="lazy"
                    className="aspect-[4/5] w-24 shrink-0 rounded-[0.5rem] object-cover outline outline-1 -outline-offset-1 outline-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-didone text-[1.25rem] text-ink">{p.name}</p>
                    <p className="truncate text-[0.7rem] uppercase tracking-[0.18em] text-mute">
                      {p.role || 'Sans rôle'}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-x-4">
                      {i > 0 && (
                        <RowAction
                          action={movePortrait}
                          id={p.id}
                          dir="up"
                          label={`Avancer ${p.name}`}
                        >
                          Avant
                        </RowAction>
                      )}
                      {i < portraits.length - 1 && (
                        <RowAction
                          action={movePortrait}
                          id={p.id}
                          dir="down"
                          label={`Reculer ${p.name}`}
                        >
                          Après
                        </RowAction>
                      )}
                      <RowAction action={deletePortrait} id={p.id} label={`Supprimer ${p.name}`}>
                        Supprimer
                      </RowAction>
                    </div>
                    <Disclosure summary="Modifier">
                      <ActionForm
                        action={updatePortrait}
                        submit="Enregistrer"
                        reset={false}
                        variant="ghost"
                      >
                        <input type="hidden" name="id" value={p.id} />
                        <Field label="Nom">
                          <input
                            name="name"
                            defaultValue={p.name}
                            maxLength={60}
                            required
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Rôle">
                          <input
                            name="role"
                            defaultValue={p.role}
                            maxLength={80}
                            className={inputClass}
                          />
                        </Field>
                        <Field label="Nouvelle photo (facultatif)">
                          <input
                            name="photo"
                            type="file"
                            accept={ACCEPT}
                            className={fileInputClass}
                          />
                        </Field>
                      </ActionForm>
                    </Disclosure>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ActionForm
            action={createPortrait}
            submit="Ajouter le portrait"
            success="Portrait ajouté."
            title="Nouveau portrait"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom">
                <input name="name" maxLength={60} required className={inputClass} />
              </Field>
              <Field label="Rôle">
                <input
                  name="role"
                  maxLength={80}
                  placeholder="Ex. Bras droit"
                  className={inputClass}
                />
              </Field>
              <Field label="Photo" className="sm:col-span-2">
                <input
                  name="photo"
                  type="file"
                  accept={ACCEPT}
                  required
                  className={fileInputClass}
                />
              </Field>
            </div>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
