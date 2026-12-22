import { deleteContract, saveContract } from '@/app/gestion/contract-actions';
import { DateTimeField } from '@/components/gestion/DateTimeField';
import { ActionForm } from '@/components/gestion/ActionForm';
import {
  Badge,
  Disclosure,
  Empty,
  Field,
  FoldPanel,
  options,
  Select,
} from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { fileInputClass, inputClass, textareaClass } from '@/components/gestion/styles';
import { CONTRACT_STATUS_LABELS, dollars } from '@/config/management-labels';
import { formatDay } from '@/server/week';
import { imageUrl } from '@/utils/image-url';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

export const STATUS_TONE = { ACTIVE: 'ok', DONE: 'neutral', CANCELLED: 'urgent' } as const;
export const isoDay = (at: Date | null | undefined) => (at ? at.toISOString().slice(0, 10) : '');

type ContractValues = {
  id: string;
  garage: string;
  memberId: string | null;
  amount: number;
  startsOn: Date;
  endsOn: Date | null;
  status: keyof typeof CONTRACT_STATUS_LABELS;
  notes: string;
};

function ContractFields({
  contract,
  members,
}: {
  contract?: ContractValues;
  members: { value: string; label: string }[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {contract && <input type="hidden" name="id" value={contract.id} />}
      <Field label="Garage">
        <input
          name="garage"
          required
          maxLength={80}
          defaultValue={contract?.garage}
          placeholder="Benny’s, LS Customs…"
          className={inputClass}
        />
      </Field>
      <Field label="Suivi par">
        <Select
          name="memberId"
          options={members}
          placeholder="Personne"
          defaultValue={contract?.memberId ?? ''}
        />
      </Field>
      <Field label="Montant ($)">
        <input
          name="amount"
          type="number"
          min={0}
          defaultValue={contract?.amount ?? ''}
          className={inputClass}
        />
      </Field>
      <Field label="Début">
        <DateTimeField
          name="startsOn"
          withTime={false}
          required
          defaultValue={isoDay(contract?.startsOn ?? new Date())}
        />
      </Field>
      <Field label="Fin (facultatif)">
        <DateTimeField name="endsOn" withTime={false} defaultValue={isoDay(contract?.endsOn)} />
      </Field>
      <Field label="Statut">
        <Select
          name="status"
          options={options(CONTRACT_STATUS_LABELS)}
          defaultValue={contract?.status ?? 'ACTIVE'}
        />
      </Field>
      <Field label="Ce qui est convenu" className="sm:col-span-2">
        <textarea
          name="notes"
          maxLength={1000}
          defaultValue={contract?.notes}
          className={textareaClass}
        />
      </Field>
      <Field label="Photo du contrat (PNG, JPEG ou WebP, 10 Mo au plus)">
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

type Contract = ContractValues & { imageId: string | null; member: { rpName: string } | null };

/** Onglet « Garage » : les contrats passés avec des garages (ADR 0013). */
export function GarageContracts({
  contracts,
  members: memberOptions,
  manage,
}: {
  contracts: Contract[];
  members: { value: string; label: string }[];
  manage: boolean;
}) {
  const active = contracts.filter((c) => c.status === 'ACTIVE').length;
  return (
    <>
      {manage && (
        <FoldPanel summary="Ajouter un contrat garage">
          <ActionForm action={saveContract} submit="Ajouter le contrat" success="Contrat ajouté.">
            <ContractFields members={memberOptions} />
          </ActionForm>
        </FoldPanel>
      )}

      <Section
        title="Contrats garage"
        action={
          <span className="tabular-nums">
            {active} en cours · {contracts.length} au total
          </span>
        }
      >
        {contracts.length === 0 ? (
          <Empty>
            Aucun contrat pour l’instant.
            {manage && ' Ajoute le premier avec « Ajouter un contrat », plus haut.'}
          </Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {contracts.map((c) => (
              <Removable
                action={deleteContract}
                key={c.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-[0.625rem] bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                {c.imageId ? (
                  <a
                    href={imageUrl(c.imageId)}
                    data-zoom="contrats"
                    aria-label={`Ouvrir la photo du contrat ${c.garage}`}
                    className="block"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                    <img
                      src={imageUrl(c.imageId)}
                      alt=""
                      loading="lazy"
                      className="aspect-[16/9] w-full object-cover transition-[filter] duration-500 hover:brightness-110"
                    />
                  </a>
                ) : (
                  <div className="grid aspect-[16/9] place-items-center bg-white/[0.02] text-[0.72rem] uppercase tracking-[0.2em] text-mute">
                    Pas de photo
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="min-w-0 truncate font-didone text-[1.5rem] leading-tight text-ink">
                      {c.garage}
                    </h3>
                    <Badge tone={STATUS_TONE[c.status]}>{CONTRACT_STATUS_LABELS[c.status]}</Badge>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.85rem]">
                    <div>
                      <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">
                        Suivi par
                      </dt>
                      <dd className="text-ink">{c.member?.rpName ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">
                        Montant
                      </dt>
                      <dd className="tabular-nums text-ink">
                        {c.amount ? dollars(c.amount) : '—'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">
                        Période
                      </dt>
                      <dd className="text-ink">
                        Du {formatDay(c.startsOn)}
                        {c.endsOn ? ` au ${formatDay(c.endsOn)}` : ', sans fin fixée'}
                      </dd>
                    </div>
                  </dl>
                  {c.notes && (
                    <p className="whitespace-pre-line text-pretty text-[0.9rem] leading-relaxed text-[#cfcac0]">
                      {c.notes}
                    </p>
                  )}
                  {manage && (
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                      <Disclosure summary="Modifier">
                        <ActionForm
                          action={saveContract}
                          submit="Enregistrer"
                          reset={false}
                          variant="ghost"
                        >
                          <ContractFields contract={c} members={memberOptions} />
                        </ActionForm>
                      </Disclosure>
                      <RemoveButton id={c.id} />
                    </div>
                  )}
                </div>
              </Removable>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
