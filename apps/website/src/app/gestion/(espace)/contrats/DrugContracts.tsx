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
import {
  CardFooter,
  cardClass,
  cardGridClass,
  Fact,
  isoDay,
  Notes,
  period,
  STATUS_TONE,
  Tally,
} from './parts';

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

      <Section title="Contrats drogue" action={<Tally active={active} total={contracts.length} />}>
        {contracts.length === 0 ? (
          <Empty>
            Aucune zone louée pour l’instant.
            {manage && ' Ajoute la première avec « Ajouter un contrat drogue », plus haut.'}
          </Empty>
        ) : (
          <ul className={cardGridClass}>
            {contracts.map((c) => (
              <Removable action={deleteDrugContract} key={c.id} className={cardClass('gap-3 p-5')}>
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
                    {period(c.startsOn, c.endsOn)}
                  </Fact>
                </dl>
                <Notes>{c.notes}</Notes>
                {manage && (
                  <CardFooter>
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
                  </CardFooter>
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
