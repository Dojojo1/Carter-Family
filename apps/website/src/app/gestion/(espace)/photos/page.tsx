import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import {
  createCategory,
  createPortrait,
  deleteCategory,
  deletePhoto,
  deletePortrait,
  importStarterPhotos,
  moveCategory,
  movePortrait,
  renameCategory,
  updatePortrait,
  uploadPhotos,
} from '@/app/gestion/photo-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Disclosure, Empty, Field, Help, Select, SubNav } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { PhotoCategory } from '@/components/gestion/PhotoCategory';
import { dangerButtonClass, inputClass } from '@/components/gestion/styles';
import { imageUrl, MAX_PHOTOS_PER_UPLOAD } from '@/server/photo-bank';
import { requireAccount, requireDatabase } from '@/server/session';

export const metadata: Metadata = { title: 'Photos' };

const fileClass =
  'text-sm normal-case tracking-normal text-mute file:mr-4 file:h-10 file:border-0 file:bg-line/50 file:px-4 file:text-ink';
const ACCEPT = 'image/png,image/jpeg,image/webp';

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

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  await requireAccount('photos.manage');
  const { vue } = await searchParams;
  const view = vue === 'filtres' || vue === 'portraits' ? vue : 'banque';
  const prisma = requireDatabase();
  const [photos, categories, portraits] = await Promise.all([
    prisma.sitePhoto.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, thumbId: true, imageId: true, categoryId: true },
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

  return (
    <>
      <PageHero title="Photos">
        Les photos de la vitrine et du fond de la gestion. Chaque visite de la vitrine et chaque
        page de la gestion en tirent une au hasard ; la galerie « Les archives » les montre avec
        leurs filtres. Tout ce qui est ici est visible du public.
      </PageHero>

      <SubNav
        base="/gestion/photos"
        current={view}
        items={[
          { key: 'banque', label: 'La banque', count: photos.length },
          { key: 'filtres', label: 'Filtres de la galerie', count: categories.length },
          { key: 'portraits', label: 'Portraits', count: portraits.length },
        ]}
      />

      {view === 'banque' && (
        <>
          <Section title="Ajouter des photos">
            <Help>
              Format paysage 16:9, idéalement 3840 × 2160 (2560 × 1440 au moins), envoyées en
              fichier et non par une messagerie qui les compresse. PNG, JPEG ou WebP :{' '}
              {MAX_PHOTOS_PER_UPLOAD} photos et 25 Mo au plus par envoi. Elles sont recompressées
              sur le serveur.
            </Help>
            <ActionForm action={uploadPhotos} submit="Ajouter" success="Photos ajoutées.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Photos">
                  <input
                    name="photos"
                    type="file"
                    accept={ACCEPT}
                    multiple
                    required
                    className={fileClass}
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
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {photos.map((p) => (
                  <li key={p.id} className="flex min-w-0 flex-col gap-2">
                    <a
                      href={imageUrl(p.imageId)}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-[0.5rem] outline outline-1 -outline-offset-1 outline-white/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- vignette déjà en WebP */}
                      <img
                        src={imageUrl(p.thumbId)}
                        alt="Photo de la banque"
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover transition-[scale] duration-300 hover:scale-[1.03]"
                      />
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
            title="Nouveau filtre"
          >
            <Field label="Nom">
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
                          <input name="photo" type="file" accept={ACCEPT} className={fileClass} />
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
                <input name="photo" type="file" accept={ACCEPT} required className={fileClass} />
              </Field>
            </div>
          </ActionForm>
        </Section>
      )}
    </>
  );
}
