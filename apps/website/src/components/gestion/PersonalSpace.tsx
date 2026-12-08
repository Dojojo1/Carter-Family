import Image from 'next/image';
import { addWarning, removeWarning, uploadAvatar } from '@/app/gestion/member-actions';
import { managementBanners } from '@/config/assets';
import { count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { missedQuotas, QUOTAS, scores } from '@/server/quotas';
import type { CurrentAccount } from '@/server/session';
import { requireDatabase } from '@/server/session';
import { openGaps } from '@/server/stock';
import { formatDateTime, formatDay, weekRange } from '@/server/week';
import { ActionForm } from './ActionForm';
import { Badge, Empty, Field, Help, Stat, StatGrid, Table } from './bits';
import { PageHero } from './PageHero';
import { Section } from './Panel';
import { dangerButtonClass, STATUS_LABELS, textareaClass } from './styles';

/** Avatar rond : photo du membre, sinon son initiale. */
export function Avatar({
  name,
  avatarId,
  size = 40,
}: {
  name: string;
  avatarId: string | null;
  size?: number;
}) {
  if (avatarId)
    return (
      <Image
        src={`/api/images/${avatarId}`}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="grid shrink-0 place-items-center rounded-full bg-ivoire/[0.05] font-display uppercase text-or"
    >
      {name.charAt(0)}
    </span>
  );
}

/** Espace perso d'un membre : visible par lui-même et par les comptes autorisés. */
export async function PersonalSpace({
  memberId,
  viewer,
}: {
  memberId: string;
  viewer: CurrentAccount;
}) {
  const prisma = requireDatabase();
  const week = weekRange();
  const [member, weekScores, gaps, items] = await Promise.all([
    prisma.member.findUnique({
      where: { id: memberId },
      include: {
        grade: true,
        warnings: {
          orderBy: { createdAt: 'desc' },
          include: { createdBy: { select: { username: true } } },
        },
      },
    }),
    scores(prisma, week),
    openGaps(prisma, { memberId }),
    prisma.item.findMany({ select: { id: true, name: true } }),
  ]);
  if (!member) return <Empty>Ce membre n’existe plus.</Empty>;

  const own = viewer.memberId === member.id;
  const score = weekScores.get(member.id) ?? {
    labs: 0,
    harvest: 0,
    drugSales: 0,
    actions: 0,
    heists: 0,
    gains: 0,
  };
  const missed = missedQuotas(score, member.grade);
  const itemName = new Map(items.map((i) => [i.id, i.name]));
  const inHand = gaps.filter((g) => g.open > 0).sort((a, b) => b.open - a.open);
  const asked = inHand.filter((g) => g.askedAt);
  const manageWarnings = can(viewer, 'warnings.manage');

  return (
    <>
      <PageHero photos={[managementBanners.conseil]} title={own ? 'Mon espace' : member.rpName}>
        {own ? `${member.rpName} · ` : ''}
        {member.grade?.name ?? 'Sans grade'} · {STATUS_LABELS[member.status]} · arrivé le{' '}
        {formatDay(member.joinedAt)}
      </PageHero>

      <Section title="Profil">
        <div className="flex flex-wrap items-center gap-6">
          <Avatar name={member.rpName} avatarId={member.avatarId} size={96} />
          {(own || can(viewer, 'members.edit')) && (
            <ActionForm
              action={uploadAvatar}
              submit="Changer la photo"
              success="Photo changée."
              variant="ghost"
              className="min-w-0 flex-1"
            >
              <input type="hidden" name="memberId" value={member.id} />
              <Field label="Nouvelle photo (PNG, JPEG ou WebP, 2 Mo au plus)">
                <input
                  name="photo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                  className="text-sm text-ivoire/70 file:mr-4 file:h-10 file:rounded-[10px] file:border-0 file:bg-ivoire/[0.06] file:px-4 file:text-ivoire"
                />
              </Field>
            </ActionForm>
          )}
        </div>
      </Section>

      <StatGrid>
        {QUOTAS.map((q) => {
          const target = member.grade?.[q.field] ?? 0;
          return (
            <Stat
              key={q.key}
              label={q.label}
              value={target ? `${count(score[q.key])} / ${count(target)}` : count(score[q.key])}
              tone={target ? (score[q.key] >= target ? 'good' : 'bad') : undefined}
              note={target ? 'Quota de la semaine' : 'Pas de quota'}
            />
          );
        })}
      </StatGrid>
      {missed.length === 0 &&
        member.grade &&
        QUOTAS.some((q) => (member.grade?.[q.field] ?? 0) > 0) && (
          <p className="text-sm text-emerald-300/90">Quotas de la semaine atteints.</p>
        )}
      <p className="-mt-2 text-sm text-ivoire/50">
        Gains de la semaine : {dollars(score.gains)} · braquages : {score.heists}
      </p>

      <Section title="Ce qu’il a en main">
        <Help>
          Ce qui a été retiré (ou produit) et n’est ni revenu ni déclaré dans une activité. Pour
          l’expliquer : déclare la vente, la transac ou l’utilisation dans « Activités ».
        </Help>
        {inHand.length === 0 ? (
          <Empty>Rien en main : tout est revenu ou expliqué.</Empty>
        ) : (
          <Table head={['Objet', 'En main', '']} minWidth={420}>
            {inHand.map((g) => (
              <tr key={g.itemId}>
                <th scope="row" className="text-left font-normal text-ivoire">
                  {itemName.get(g.itemId)}
                </th>
                <td className="tabular-nums">{count(g.open)}</td>
                <td>
                  {g.askedAt && (
                    <Badge tone="high">Explication demandée le {formatDateTime(g.askedAt)}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
        {asked.length > 0 && own && (
          <p className="mt-4 text-sm text-amber-200/90">
            Un chef attend une explication pour {asked.length} objet{asked.length > 1 ? 's' : ''}.
          </p>
        )}
      </Section>

      <Section
        title="Avertissements"
        action={
          <Badge tone={member.warnings.length ? 'urgent' : 'neutral'}>
            {member.warnings.length}
          </Badge>
        }
      >
        {member.warnings.length === 0 ? (
          <div className="mb-5">
            <Empty>Aucun avertissement.</Empty>
          </div>
        ) : (
          <ul className="mb-6 flex flex-col gap-2">
            {member.warnings.map((w) => (
              <li
                key={w.id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] bg-noir/40 p-3 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ivoire">{w.reason}</p>
                  <p className="text-xs text-ivoire/40">
                    {formatDateTime(w.createdAt)} ·{' '}
                    {w.automatic
                      ? 'automatique'
                      : `par ${w.createdBy?.username ?? 'compte supprimé'}`}
                  </p>
                </div>
                {manageWarnings && (
                  <form action={removeWarning}>
                    <input type="hidden" name="id" value={w.id} />
                    <button type="submit" className={dangerButtonClass}>
                      Enlever
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {manageWarnings && (
          <ActionForm
            action={addWarning}
            submit="Ajouter l’avertissement"
            success="Avertissement ajouté."
            variant="ghost"
          >
            <input type="hidden" name="memberId" value={member.id} />
            <Field label="Motif">
              <textarea name="reason" required maxLength={500} rows={2} className={textareaClass} />
            </Field>
          </ActionForm>
        )}
      </Section>
    </>
  );
}
