import { deleteCrew, deleteZone, mergeNamed, renameNamed } from '@/app/gestion/contract-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Disclosure, Empty, Field, Help, Select } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { Removable, RemoveButton } from '@/components/gestion/Removable';
import { inputClass } from '@/components/gestion/styles';
import { count, dollars } from '@/config/management-labels';
import { formatDay } from '@/server/week';

export type CrewCard = {
  id: string;
  name: string;
  /** Zones louées en ce moment. */
  zones: string[];
  contracts: number;
  transacs: number;
  total: number;
  lastTransac: Date | null;
};

export type ZoneRow = { id: string; name: string; rentedBy: string[]; contracts: number };

type Kind = 'crew' | 'zone';

/** Renommer, fusionner dans un autre nom, ou supprimer un nom inutilisé (ADR 0027). */
function Fix({
  kind,
  id,
  name,
  others,
  used,
}: {
  kind: Kind;
  id: string;
  name: string;
  others: { value: string; label: string }[];
  used: boolean;
}) {
  return (
    <div className="mt-auto flex flex-wrap items-start justify-between gap-2 border-t border-white/10 pt-2">
      <Disclosure summary="Corriger">
        <div className="flex flex-col gap-6">
          <ActionForm
            action={renameNamed}
            submit="Renommer"
            success="Renommé."
            reset={false}
            variant="ghost"
            inline
          >
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={id} />
            <Field label="Nouveau nom">
              <input
                name="name"
                required
                maxLength={60}
                defaultValue={name}
                className={inputClass}
              />
            </Field>
          </ActionForm>
          {others.length > 0 && (
            <ActionForm action={mergeNamed} submit="Fusionner" variant="ghost" inline>
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={id} />
              <Field label={`Doublon ? Tout passer dans…`}>
                <Select name="into" options={others} placeholder="Choisir" />
              </Field>
            </ActionForm>
          )}
        </div>
      </Disclosure>
      {!used && <RemoveButton id={id} />}
    </div>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">{label}</dt>
    <dd className="tabular-nums text-ink">{value}</dd>
  </div>
);

/** Onglet « Groupes » : une fiche par groupe, puis les zones (ADR 0027). */
export function Crews({
  crews,
  zones,
  manage,
}: {
  crews: CrewCard[];
  zones: ZoneRow[];
  manage: boolean;
}) {
  const crewOptions = crews.map((c) => ({ value: c.id, label: c.name }));
  const zoneOptions = zones.map((z) => ({ value: z.id, label: z.name }));
  return (
    <>
      <Section title="Groupes" action={<span className="tabular-nums">{crews.length}</span>}>
        <Help>
          Un groupe s’ajoute tout seul à sa première transac ou à son premier contrat drogue.
          {manage && ' Une faute de frappe ? « Corriger » le renomme ou le fusionne dans le bon.'}
        </Help>
        {crews.length === 0 ? (
          <Empty>Aucun groupe pour l’instant.</Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {crews.map((c) => (
              <Removable
                action={deleteCrew}
                key={c.id}
                className="flex min-w-0 flex-col gap-3 rounded-[0.625rem] bg-white/[0.03] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                <h3 className="font-didone text-[1.5rem] leading-tight text-ink">{c.name}</h3>
                {c.zones.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {c.zones.map((z) => (
                      <Badge key={z} tone="ok">
                        {z}
                      </Badge>
                    ))}
                  </div>
                )}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.85rem]">
                  <Fact label="Transacs" value={count(c.transacs)} />
                  <Fact label="Argent" value={c.total ? dollars(c.total) : '—'} />
                  <Fact label="Contrats drogue" value={count(c.contracts)} />
                  <Fact
                    label="Dernière transac"
                    value={c.lastTransac ? formatDay(c.lastTransac) : '—'}
                  />
                </dl>
                {manage && (
                  <Fix
                    kind="crew"
                    id={c.id}
                    name={c.name}
                    others={crewOptions.filter((o) => o.value !== c.id)}
                    used={c.transacs + c.contracts > 0}
                  />
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Zones" action={<span className="tabular-nums">{zones.length}</span>}>
        {zones.length === 0 ? (
          <Empty>Aucune zone pour l’instant : elles s’ajoutent avec les contrats drogue.</Empty>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {zones.map((z) => (
              <Removable
                action={deleteZone}
                key={z.id}
                className="flex min-w-0 flex-col gap-2 rounded-[0.625rem] bg-white/[0.03] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                <h3 className="font-didone text-[1.3rem] leading-tight text-ink">{z.name}</h3>
                <p className="text-[0.9rem] text-mute">
                  {z.rentedBy.length > 0 ? `Louée à ${z.rentedBy.join(', ')}` : 'Libre'}
                  {' · '}
                  {count(z.contracts)} contrat{z.contracts > 1 ? 's' : ''}
                </p>
                {manage && (
                  <Fix
                    kind="zone"
                    id={z.id}
                    name={z.name}
                    others={zoneOptions.filter((o) => o.value !== z.id)}
                    used={z.contracts > 0}
                  />
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
