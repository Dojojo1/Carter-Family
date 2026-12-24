import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Disclosure, Empty, SubNav, Table } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { QUESTION_LABELS, RECRUITMENT_FORM } from '@/config/recruitment-form';
import { readAnswers } from '@/server/recruitment-rules';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDateTime, formatDay } from '@/server/week';
import { imageUrl } from '@/utils/image-url';

export const metadata: Metadata = { title: 'Recrutement' };

const QUESTION_IDS = RECRUITMENT_FORM.steps.flatMap((s) => s.questions.map((q) => q.id));

type Decision = 'ACCEPTED' | 'REFUSED' | null;

function DecisionBadge({
  decision,
  open,
  filling = false,
}: {
  decision: Decision;
  open: boolean;
  /** ticket ouvert, formulaire pas encore envoyé (ADR 0037) */
  filling?: boolean;
}) {
  if (decision === 'ACCEPTED') return <Badge tone="ok">Acceptée</Badge>;
  if (decision === 'REFUSED') return <Badge tone="urgent">Refusée</Badge>;
  if (open && filling) return <Badge tone="neutral">Formulaire en cours</Badge>;
  return <Badge tone={open ? 'high' : 'neutral'}>{open ? 'En attente' : 'Sans décision'}</Badge>;
}

/** Messages du ticket gardés à la fermeture (ADR 0035), lus avec prudence : du JSON en base. */
function readTranscript(value: unknown): { author: string; at: string; content: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((line: unknown) => {
    if (!line || typeof line !== 'object') return [];
    const { author, at, content } = line as Record<string, unknown>;
    return typeof author === 'string' && typeof at === 'string' && typeof content === 'string'
      ? [{ author, at, content }]
      : [];
  });
}

/** Candidatures venues des tickets Discord : ouvertes, archivées, et le détail de chacune. */
export default async function RecruitmentPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; id?: string }>;
}) {
  await requireAccount('recruitment.view');
  const prisma = requireDatabase();
  const { vue, id } = await searchParams;
  const view = vue === 'archives' ? 'archives' : 'ouverts';

  const [list, openCount, selected] = await Promise.all([
    prisma.application.findMany({
      where: { status: view === 'archives' ? 'CLOSED' : 'OPEN' },
      orderBy: view === 'archives' ? { closedAt: 'desc' } : { openedAt: 'desc' },
      take: 200,
      select: {
        id: true,
        discordName: true,
        answers: true,
        decision: true,
        openedAt: true,
        submittedAt: true,
        closedAt: true,
      },
    }),
    prisma.application.count({ where: { status: 'OPEN' } }),
    id && /^[a-z0-9]{1,64}$/i.test(id)
      ? prisma.application.findFirst({
          where: { id, status: { not: 'DRAFT' } },
          include: { photos: { select: { imageId: true } } },
        })
      : null,
  ]);
  const others = selected
    ? await prisma.application.findMany({
        where: {
          discordUserId: selected.discordUserId,
          status: { not: 'DRAFT' },
          id: { not: selected.id },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, createdAt: true, decision: true, status: true },
      })
    : [];
  const base = `/gestion/recrutement${view === 'archives' ? '?vue=archives&' : '?'}id=`;

  return (
    <>
      <PageTitle title="Recrutement" />
      <SubNav
        clock
        base="/gestion/recrutement"
        current={view}
        items={[
          { key: 'ouverts', label: 'Tickets ouverts', count: openCount },
          { key: 'archives', label: 'Archives' },
        ]}
      />

      <Section title={view === 'archives' ? 'Candidatures archivées' : 'Tickets ouverts'}>
        {list.length === 0 ? (
          <Empty>
            {view === 'archives'
              ? 'Aucune candidature archivée.'
              : 'Aucun ticket ouvert. Ils arrivent quand quelqu’un clique sur « Candidater » sur Discord.'}
          </Empty>
        ) : (
          <Table head={['Nom RP', 'Discord', 'Décision', view === 'archives' ? 'Fermé' : 'Ouvert']}>
            {list.map((a) => {
              const at = view === 'archives' ? a.closedAt : a.openedAt;
              return (
                <tr key={a.id} aria-current={a.id === selected?.id ? 'true' : undefined}>
                  <th scope="row" className="text-left text-ink">
                    <Link
                      href={`${base}${a.id}`}
                      className="underline decoration-line underline-offset-4 hover:decoration-ink"
                    >
                      {readAnswers(a.answers).rpName ?? a.discordName}
                    </Link>
                  </th>
                  <td className="text-mute">{a.discordName}</td>
                  <td>
                    <DecisionBadge
                      decision={a.decision}
                      open={view !== 'archives'}
                      filling={!a.submittedAt}
                    />
                  </td>
                  <td className="text-mute">{at ? formatDateTime(at) : ''}</td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>

      {selected && (
        <Section
          title={`Candidature : ${readAnswers(selected.answers).rpName ?? selected.discordName}`}
        >
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-mute">Discord</dt>
            <dd className="text-ink">
              {selected.discordName} <span className="text-mute">({selected.discordUserId})</span>
            </dd>
            <dt className="text-mute">Décision</dt>
            <dd>
              <DecisionBadge
                decision={selected.decision}
                open={selected.status === 'OPEN'}
                filling={!selected.submittedAt}
              />
              {selected.decidedByName && selected.decidedAt && (
                <span className="ml-2 text-mute">
                  par {selected.decidedByName}, {formatDateTime(selected.decidedAt)}
                </span>
              )}
            </dd>
            {selected.closedAt && (
              <>
                <dt className="text-mute">Fermé</dt>
                <dd className="text-ink">
                  {formatDateTime(selected.closedAt)}
                  {selected.closedByName && ` par ${selected.closedByName}`}
                </dd>
              </>
            )}
          </dl>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {QUESTION_IDS.map((q) => {
              const answer = readAnswers(selected.answers)[q];
              return answer ? (
                <div key={q} className="min-w-0">
                  <dt className="text-[0.68rem] uppercase tracking-[0.18em] text-mute">
                    {QUESTION_LABELS[q]}
                  </dt>
                  <dd className="mt-1 whitespace-pre-line break-words text-[0.95rem] text-ink">
                    {answer}
                  </dd>
                </div>
              ) : null;
            })}
          </dl>

          {selected.photos.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-4">
              {selected.photos.map((p) => (
                <li key={p.imageId}>
                  <a
                    href={imageUrl(p.imageId)}
                    data-zoom="candidature"
                    className="block overflow-hidden rounded-[0.5rem] outline outline-1 -outline-offset-1 outline-white/10"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
                    <img
                      src={imageUrl(p.imageId)}
                      alt="Photo envoyée dans le ticket"
                      className="h-40 w-auto object-cover"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {others.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2 text-[0.95rem] text-ink">
                Autres candidatures de cette personne
              </h3>
              <ul className="flex flex-col gap-1 text-sm">
                {others.map((o) => (
                  <li key={o.id} className="flex items-center gap-3">
                    <Link
                      href={`/gestion/recrutement${o.status === 'CLOSED' ? '?vue=archives&' : '?'}id=${o.id}`}
                      className="underline decoration-line underline-offset-4 hover:decoration-ink"
                    >
                      {formatDay(o.createdAt)}
                    </Link>
                    <DecisionBadge decision={o.decision} open={o.status === 'OPEN'} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {readTranscript(selected.transcript).length > 0 && (
            <div className="mt-6">
              <Disclosure summary="Messages du ticket">
                <ol className="flex flex-col gap-3 text-sm">
                  {readTranscript(selected.transcript).map((line, i) => (
                    <li key={i}>
                      <p className="text-mute">
                        {line.author} · {formatDateTime(new Date(line.at))}
                      </p>
                      <p className="whitespace-pre-line break-words text-ink">
                        {line.content || '(photo ou message vide)'}
                      </p>
                    </li>
                  ))}
                </ol>
              </Disclosure>
            </div>
          )}
        </Section>
      )}
    </>
  );
}
