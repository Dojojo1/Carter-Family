import { NoteForButton } from './NotingFor';
import Image from 'next/image';
import { addWarning, removeWarning, uploadAvatar } from '@/app/gestion/member-actions';
import { count, dollars } from '@/config/management-labels';
import { can } from '@/server/permissions';
import { missedQuotas, QUOTAS, scores } from '@/server/quotas';
import type { CurrentAccount } from '@/server/session';
import { requireDatabase } from '@/server/session';
import { formatDateTime, formatDay, weekRange } from '@/server/week';
import { ActionForm } from './ActionForm';
import { Badge, Empty, Field, Stat, StatGrid } from './bits';
import { PageTitle } from './PageClock';
import { PageHero } from './PageHero';
import { Section } from './Panel';
import { cn } from '@/utils/cn';
import { fileInputClass, STATUS_LABELS, textareaClass } from './styles';
import { imageUrl } from '@/utils/image-url';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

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
        src={imageUrl(avatarId)}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
        style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
      />
    );
  return (
    <span
      aria-hidden
      style={{
        width: `${size / 16}rem`,
        height: `${size / 16}rem`,
        fontSize: `${(size * 0.42) / 16}rem`,
      }}
      className="grid shrink-0 place-items-center rounded-full bg-line/50 font-didone uppercase text-accent"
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
  const [member, weekScores] = await Promise.all([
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
  const manageWarnings = can(viewer, 'warnings.manage');

  return (
    <>
      {/* Mon espace : pas d'en-tête, l'heure est dans le cadre Profil ; la fiche d'un autre membre
          garde son nom en titre. */}
      {own ? (
        <PageTitle title="Mon espace" />
      ) : (
        <PageHero title={member.rpName} showTitle>
          {member.grade?.name ?? 'Sans grade'} · {STATUS_LABELS[member.status]} · arrivé le{' '}
          {formatDay(member.joinedAt)}
          {viewer.isOwner && member.status !== 'LEFT' && (
            <span className="mt-3 block">
              <NoteForButton memberId={member.id} name={member.rpName} />
            </span>
          )}
        </PageHero>
      )}

      <Section title="Profil" clock={own}>
        <div className="flex flex-wrap items-center gap-6">
          <Avatar name={member.rpName} avatarId={member.avatarId} size={96} />
          {(own || can(viewer, 'members.edit')) && (
            <ActionForm
              action={uploadAvatar}
              submit="Changer la photo"
              success="Photo changée."
              variant="ghost"
              inline
              className="min-w-0 flex-1"
            >
              <input type="hidden" name="memberId" value={member.id} />
              <Field label="Nouvelle photo (PNG, JPEG ou WebP, 10 Mo au plus)">
                <input
                  name="photo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                  className={fileInputClass}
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
          <p className="text-sm text-ok">Quotas de la semaine atteints.</p>
        )}
      <p className="-mt-2 text-sm text-mute">
        Gains de la semaine : {dollars(score.gains)} · braquages : {score.heists}
      </p>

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
              <Removable
                action={removeWarning}
                key={w.id}
                className="flex flex-wrap items-center gap-3 bg-ground/40 p-3 border border-line"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{w.reason}</p>
                  <p className="text-xs text-mute">
                    {formatDateTime(w.createdAt)} ·{' '}
                    {w.automatic
                      ? 'automatique'
                      : `par ${w.createdBy?.username ?? 'compte supprimé'}`}
                  </p>
                </div>
                {manageWarnings && <RemoveButton id={w.id} label="Enlever" />}
              </Removable>
            ))}
          </ul>
        )}
        {manageWarnings && (
          <ActionForm
            action={addWarning}
            submit="Ajouter l’avertissement"
            success="Avertissement ajouté."
            variant="ghost"
            inline
          >
            <input type="hidden" name="memberId" value={member.id} />
            <Field label="Motif">
              <textarea
                name="reason"
                required
                maxLength={500}
                rows={1}
                className={cn(textareaClass, 'min-h-11 [field-sizing:content]')}
              />
            </Field>
          </ActionForm>
        )}
      </Section>
    </>
  );
}
