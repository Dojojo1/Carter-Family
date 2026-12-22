import type { ReactNode } from 'react';
import { deleteDrugContract, saveDrugContract } from '@/app/gestion/contract-actions';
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
import { DateTimeField } from '@/components/gestion/DateTimeField';
import { SuggestField } from '@/components/gestion/NameSuggest';
import { Section } from '@/components/gestion/Panel';
import { Removable, RemoveButton } from '@/components/gestion/Removable';
import { inputClass, textareaClass } from '@/components/gestion/styles';
import { CONTRACT_STATUS_LABELS, dollars, PRICE_KIND_LABELS } from '@/config/management-labels';
import { formatDay } from '@/server/week';
import { isoDay, STATUS_TONE } from './GarageContracts';

type DrugContract = {
  id: string;
  crew: { name: string };
  zone: { name: string };
  memberId: string | null;
  member: { rpName: string } | null;
  priceKind: keyof typeof PRICE_KIND_LABELS;
  amount: number;
  startsOn: Date;
  endsOn: Date | null;
  status: keyof typeof CONTRACT_STATUS_LABELS;
  notes: string;
};

type Lists = {
  members: { value: string; label: string }[];
  crews: string[];
  zones: string[];
};

/** Prix d'un contrat drogue : « 5 000 $ / semaine » ou « 20 000 $ au total ». */
export const contractPrice = (c: { amount: number; priceKind: keyof typeof PRICE_KIND_LABELS }) =>
  c.amount ? `${dollars(c.amount)} ${c.priceKind === 'WEEKLY' ? '/ semaine' : 'au total'}` : '—';

function DrugContractFields({
  contract,
  members,
  crews,
  zones,
}: Lists & { contract?: DrugContract }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {contract && <input type="hidden" name="id" value={contract.id} />}
      <Field label="Groupe">
        <SuggestField
          name="crew"
          names={crews}
          defaultValue={contract?.crew.name ?? ''}
          placeholder="Nom du groupe"
          className={inputClass}
        />
      </Field>
      <Field label="Zone louée">
        <SuggestField
          name="zone"
          names={zones}
          defaultValue={contract?.zone.name ?? ''}
          placeholder="Nom de la zone"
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
      <Field label="Prix ($)">
        <input
          name="amount"
          type="number"
          min={0}
          defaultValue={contract?.amount ?? ''}
          className={inputClass}
        />
      </Field>
      <Field label="Prix compté">
        <Select
          name="priceKind"
          options={options(PRICE_KIND_LABELS)}
          defaultValue={contract?.priceKind ?? 'WEEKLY'}
        />
      </Field>
      <Field label="Statut">
        <Select
          name="status"
          options={options(CONTRACT_STATUS_LABELS)}
          defaultValue={contract?.status ?? 'ACTIVE'}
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
      <Field label="Ce qui est convenu" className="sm:col-span-2 lg:col-span-3">
        <textarea
          name="notes"
          maxLength={1000}
          defaultValue={contract?.notes}
          className={textareaClass}
        />
      </Field>
    </div>
  );
}

const Fact = ({
  label,
  children,
  wide,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) => (
  <div className={wide ? 'col-span-2' : undefined}>
    <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">{label}</dt>
    <dd className="tabular-nums text-ink">{children}</dd>
  </div>
);

/** Onglet « Drogue » : les zones louées à des groupes (ADR 0027). */
export function DrugContracts({
  contracts,
  manage,
  ...lists
}: Lists & { contracts: DrugContract[]; manage: boolean }) {
  const active = contracts.filter((c) => c.status === 'ACTIVE').length;
  return (
    <>
      {manage && (
        <FoldPanel summary="Ajouter un contrat drogue">
          <ActionForm
            action={saveDrugContract}
            submit="Ajouter le contrat"
            success="Contrat ajouté."
          >
            <DrugContractFields {...lists} />
          </ActionForm>
        </FoldPanel>
      )}

      <Section
        title="Contrats drogue"
        action={
          <span className="tabular-nums">
            {active} en cours · {contracts.length} au total
          </span>
        }
      >
        {contracts.length === 0 ? (
          <Empty>
            Aucune zone louée pour l’instant.
            {manage && ' Ajoute la première avec « Ajouter un contrat drogue », plus haut.'}
          </Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {contracts.map((c) => (
              <Removable
                action={deleteDrugContract}
                key={c.id}
                className="flex min-w-0 flex-col gap-3 rounded-[0.625rem] bg-white/[0.03] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="min-w-0 font-didone text-[1.5rem] leading-tight text-ink">
                    {c.zone.name}
                    <span className="block font-gestion text-[0.9rem] text-mute">
                      louée à {c.crew.name}
                    </span>
                  </h3>
                  <Badge tone={STATUS_TONE[c.status]}>{CONTRACT_STATUS_LABELS[c.status]}</Badge>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.85rem]">
                  <Fact label="Suivi par">{c.member?.rpName ?? '—'}</Fact>
                  <Fact label="Prix">{contractPrice(c)}</Fact>
                  <Fact label="Période" wide>
                    Du {formatDay(c.startsOn)}
                    {c.endsOn ? ` au ${formatDay(c.endsOn)}` : ', sans fin fixée'}
                  </Fact>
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
                        action={saveDrugContract}
                        submit="Enregistrer"
                        reset={false}
                        variant="ghost"
                      >
                        <DrugContractFields contract={c} {...lists} />
                      </ActionForm>
                    </Disclosure>
                    <RemoveButton id={c.id} />
                  </div>
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
