import {
  deleteCrew,
  deleteZone,
  mergeNamed,
  renameNamed,
  saveCrew,
} from '@/app/gestion/contract-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { PrivateNotes, type PrivateNoteRow } from '@/components/gestion/PrivateNotes';
import {
  Badge,
  Disclosure,
  Empty,
  Field,
  FoldPanel,
  Help,
  options,
  Select,
} from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { Removable, RemoveButton } from '@/components/gestion/Removable';
import { inputClass, textareaClass } from '@/components/gestion/styles';
import { count, CREW_RELATION_LABELS, dollars } from '@/config/management-labels';
import type { NamedKind } from '@/server/crews';
import { formatDay } from '@/server/week';
import { CardFooter, cardClass, cardGridClass, Fact, Notes } from './parts';

export type CrewCard = {
  id: string;
  name: string;
  /** Zones louées en ce moment. */
  zones: string[];
  contracts: number;
  transacs: number;
  total: number;
  lastTransac: Date | null;
  relation: keyof typeof CREW_RELATION_LABELS;
  contact: string;
  phone: string;
  notes: string;
  /** Encore lié à quelque chose : se fusionne au lieu de se supprimer. */
  used: boolean;
  /** null : le compte n'a pas le droit de les lire. */
  privateNotes: PrivateNoteRow[] | null;
};

const RELATION_TONE = { ALLY: 'ok', NEUTRAL: 'neutral', ENEMY: 'urgent' } as const;

/** Relation, contact et notes d'un groupe ; sans groupe, un groupe à ajouter (ADR 0040). */
function CrewForm({ crew }: { crew?: CrewCard }) {
  return (
    <ActionForm
      action={saveCrew}
      submit={crew ? 'Enregistrer' : 'Ajouter le groupe'}
      success={crew ? 'Enregistré.' : 'Groupe ajouté.'}
      reset={!crew}
      variant={crew ? 'ghost' : 'primary'}
    >
      {crew && <input type="hidden" name="id" value={crew.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {!crew && (
          <Field label="Nom du groupe">
            <input name="name" required maxLength={60} className={inputClass} />
          </Field>
        )}
        <Field label="Relation">
          <Select
            name="relation"
            defaultValue={crew?.relation ?? 'NEUTRAL'}
            options={options(CREW_RELATION_LABELS)}
          />
        </Field>
        <Field label="Contact">
          <input
            name="contact"
            maxLength={80}
            defaultValue={crew?.contact}
            className={inputClass}
          />
        </Field>
        <Field label="Téléphone">
          <input
            name="phone"
            inputMode="tel"
            maxLength={20}
            defaultValue={crew?.phone}
            className={inputClass}
          />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea
            name="notes"
            rows={2}
            maxLength={1000}
            defaultValue={crew?.notes}
            className={textareaClass}
          />
        </Field>
      </div>
    </ActionForm>
  );
}

export type ZoneRow = { id: string; name: string; rentedBy: string[]; contracts: number };

/** Renommer, fusionner dans un autre nom, ou supprimer un nom inutilisé (ADR 0027). */
function Fix({
  kind,
  id,
  name,
  others,
  used,
}: {
  kind: NamedKind;
  id: string;
  name: string;
  others: { value: string; label: string }[];
  used: boolean;
}) {
  return (
    <CardFooter>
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
              <Field label="Doublon ? Tout passer dans…">
                <Select name="into" options={others} placeholder="Choisir" />
              </Field>
            </ActionForm>
          )}
        </div>
      </Disclosure>
      {!used && <RemoveButton id={id} />}
    </CardFooter>
  );
}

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
          Un groupe s’ajoute tout seul à sa première transac ou à son premier contrat drogue
          {manage ? ', ou à la main en bas de page.' : '.'}
          {manage && ' Une faute de frappe ? « Corriger » le renomme ou le fusionne dans le bon.'}
        </Help>
        {crews.length === 0 ? (
          <Empty>Aucun groupe pour l’instant.</Empty>
        ) : (
          <ul className={cardGridClass}>
            {crews.map((c) => (
              <Removable action={deleteCrew} key={c.id} className={cardClass('gap-3 p-5')}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-didone text-[1.5rem] leading-tight text-ink">{c.name}</h3>
                  <Badge tone={RELATION_TONE[c.relation]}>{CREW_RELATION_LABELS[c.relation]}</Badge>
                </div>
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
                  <Fact label="Transacs">{count(c.transacs)}</Fact>
                  <Fact label="Argent">{c.total ? dollars(c.total) : '—'}</Fact>
                  <Fact label="Contrats drogue">{count(c.contracts)}</Fact>
                  <Fact label="Dernière transac">
                    {c.lastTransac ? formatDay(c.lastTransac) : '—'}
                  </Fact>
                  {c.contact && <Fact label="Contact">{c.contact}</Fact>}
                  {c.phone && <Fact label="Téléphone">{c.phone}</Fact>}
                </dl>
                <Notes>{c.notes}</Notes>
                {c.privateNotes && (
                  <Disclosure
                    summary={`Notes privées${c.privateNotes.length ? ` (${c.privateNotes.length})` : ''}`}
                  >
                    <PrivateNotes target="crew" targetId={c.id} notes={c.privateNotes} />
                  </Disclosure>
                )}
                {manage && (
                  <Disclosure summary="Modifier la fiche">
                    <CrewForm crew={c} />
                  </Disclosure>
                )}
                {manage && (
                  <Fix
                    kind="crew"
                    id={c.id}
                    name={c.name}
                    others={crewOptions.filter((o) => o.value !== c.id)}
                    used={c.used}
                  />
                )}
              </Removable>
            ))}
          </ul>
        )}
      </Section>

      {manage && (
        <FoldPanel summary="Ajouter un groupe">
          <CrewForm />
        </FoldPanel>
      )}

      <Section title="Zones" action={<span className="tabular-nums">{zones.length}</span>}>
        {zones.length === 0 ? (
          <Empty>Aucune zone pour l’instant : elles s’ajoutent avec les contrats drogue.</Empty>
        ) : (
          <ul className={cardGridClass}>
            {zones.map((z) => (
              <Removable action={deleteZone} key={z.id} className={cardClass('gap-2 p-5')}>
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
