import type { Metadata } from 'next';
import { deleteContract, saveContract } from '@/app/gestion/contract-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Badge, Disclosure, Empty, Field, options, Select } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass, inputClass, textareaClass } from '@/components/gestion/styles';
import { CONTRACT_STATUS_LABELS, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay } from '@/server/week';

export const metadata: Metadata = { title: 'Contrats' };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const STATUS_TONE = { ACTIVE: 'ok', DONE: 'neutral', CANCELLED: 'urgent' } as const;
const isoDay = (at: Date | null | undefined) => (at ? at.toISOString().slice(0, 10) : '');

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
        <input
          name="startsOn"
          type="date"
          required
          defaultValue={isoDay(contract?.startsOn ?? new Date())}
          className={inputClass}
        />
      </Field>
      <Field label="Fin (facultatif)">
        <input
          name="endsOn"
          type="date"
          defaultValue={isoDay(contract?.endsOn)}
          className={inputClass}
        />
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
          className="text-sm text-mute file:mr-4 file:h-10 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:text-ink"
        />
      </Field>
    </div>
  );
}

export default async function ContractsPage() {
  const account = await requireAccount('contracts.view');
  const manage = can(account, 'contracts.manage');
  const prisma = requireDatabase();
  const [contracts, members] = await Promise.all([
    prisma.contract.findMany({
      orderBy: [{ status: 'asc' }, { startsOn: 'desc' }],
      include: { member: { select: { rpName: true } } },
    }),
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true },
    }),
  ]);
  const memberOptions = members.map((m) => ({ value: m.id, label: m.rpName }));
  const active = contracts.filter((c) => c.status === 'ACTIVE').length;

  return (
    <>
      <PageHero title="Contrats">
        Les contrats de la famille avec les garages : qui les suit, ce qui est convenu, la photo du
        papier signé.
      </PageHero>

      {manage && (
        <details className="group g-glass g-corners relative rounded-[0.875rem]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-[0.875rem] px-5 text-[0.98rem] transition-[background-color] duration-150 hover:bg-or/[0.07] [&::-webkit-details-marker]:hidden">
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="size-4 shrink-0 fill-none stroke-current stroke-2 text-mute transition-[rotate] duration-200 group-open:rotate-90"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
            Ajouter un contrat
          </summary>
          <div className="border-t border-white/10 p-5">
            <ActionForm action={saveContract} submit="Ajouter le contrat" success="Contrat ajouté.">
              <ContractFields members={memberOptions} />
            </ActionForm>
          </div>
        </details>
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
              <li
                key={c.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-[0.625rem] bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                {c.imageId ? (
                  <a
                    href={`${BASE}/api/images/${c.imageId}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ouvrir la photo du contrat ${c.garage}`}
                    className="block"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                    <img
                      src={`${BASE}/api/images/${c.imageId}`}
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
                      <form action={deleteContract}>
                        <input type="hidden" name="id" value={c.id} />
                        <button type="submit" className={dangerButtonClass}>
                          Supprimer
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
