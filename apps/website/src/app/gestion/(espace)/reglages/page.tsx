import type { Metadata } from 'next';
import { saveQuotas } from '@/app/gestion/grade-actions';
import {
  backupNow,
  publishRecruitPanel,
  publishRules,
  saveSettings,
  sendGreetingTest,
} from '@/app/gestion/settings-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { MessageEditor, type MessageValues } from '@/components/gestion/MessageEditor';
import { Empty, Field, Help, Select, SubNav, Table } from '@/components/gestion/bits';
import { Submit } from '@/components/gestion/forms';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass, textareaClass } from '@/components/gestion/styles';
import { backupStatus } from '@/server/backup-run';
import { dollars } from '@/config/management-labels';
import { loadCostTable } from '@/server/pay';
import { can } from '@/server/permissions';
import { QUOTAS } from '@/server/quotas';
import { botDoor } from '@/server/bot-actions';
import { recruitPanelPending } from '@/server/recruitment';
import { requireAccount, requireDatabase } from '@/server/session';
import { readSettings, roleList, SETTINGS, type SettingKey } from '@/server/settings';
import { AGENDA_MESSAGE_DEFAULTS } from '@/utils/agenda-message';
import { BUTTON_STYLES, GREETING_PLACEHOLDERS } from '@/utils/recruitment-message';
import { WARNING_DEFAULTS } from '@/utils/warning-message';
import { REPORT_DEFAULTS } from '@/utils/weekly-report';

export const metadata: Metadata = { title: 'Réglages' };

const WHEN = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'full',
  timeStyle: 'short',
});

/** Onglet Discord : un cadre par usage. Un rôle se choisit dans la liste des rôles du serveur. */
const GROUPS: { title: string; help: string; keys: SettingKey[] }[] = [
  {
    title: 'Accès au site',
    help: 'Seuls les membres qui ont ce rôle sur Discord peuvent se connecter (fiche 0019).',
    keys: ['memberRoleId'],
  },
  {
    title: 'Agenda',
    help: 'Annonces et rappels des événements famille. Sans salon de l’agenda, ils vont dans le salon des annonces. Le texte des messages se règle dans « Messages Discord ».',
    keys: ['agendaChannelId', 'familyRoleId'],
  },
  {
    title: 'Salons',
    help: 'Identifiants copiés depuis Discord (mode développeur : clic droit, « Copier l’identifiant »). Les avertissements partent dans le salon perso du membre, cherché dans la catégorie des salons perso.',
    keys: ['announceChannelId', 'alertChannelId', 'personalCategoryId'],
  },
];
const ROLE_KEYS: SettingKey[] = ['memberRoleId', 'familyRoleId'];
const PAY_KEYS: SettingKey[] = ['payDrugSale', 'payTransaction', 'payHeist', 'payAction'];
/** Réglages de l'onglet « Messages Discord » (agenda, bilan du dimanche, avertissements). */
const MESSAGE_KEYS = Object.keys({
  ...AGENDA_MESSAGE_DEFAULTS,
  ...REPORT_DEFAULTS,
  ...WARNING_DEFAULTS,
}) as (keyof MessageValues)[];
/** Arrivées et départs : un salon et les trois lignes de la carte (ADR 0035). */
type CardLine =
  | 'welcomeTitle'
  | 'welcomeCardTitle'
  | 'welcomeCardText'
  | 'goodbyeTitle'
  | 'goodbyeCardTitle'
  | 'goodbyeCardText';

const GREETING_GROUPS: { title: string; channel: SettingKey; lines: CardLine[] }[] = [
  {
    title: 'Arrivées',
    channel: 'welcomeChannelId',
    lines: ['welcomeTitle', 'welcomeCardTitle', 'welcomeCardText'],
  },
  {
    title: 'Départs',
    channel: 'goodbyeChannelId',
    lines: ['goodbyeTitle', 'goodbyeCardTitle', 'goodbyeCardText'],
  },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const account = await requireAccount('settings.manage');
  const prisma = requireDatabase();
  const manageQuotas = can(account, 'permissions.manage');
  const [values, backup, roles, grades] = await Promise.all([
    readSettings(prisma),
    account.isOwner ? backupStatus(prisma) : null,
    prisma.discordRole.findMany({
      orderBy: { position: 'desc' },
      select: { id: true, name: true, color: true, grade: { select: { id: true } } },
    }),
    manageQuotas ? prisma.grade.findMany({ orderBy: { rank: 'asc' } }) : [],
  ]);
  const views = [
    'discord',
    'messages',
    'recrutement',
    'arrivees',
    'reglement',
    'remuneration',
    ...(manageQuotas ? ['quotas'] : []),
    ...(backup ? ['sauvegarde'] : []),
  ];
  const asked = (await searchParams).vue;
  const view = views.find((v) => v === asked) ?? 'discord';
  const costs = view === 'remuneration' ? await loadCostTable(prisma) : [];
  const panelPending = view === 'recrutement' && (await recruitPanelPending(prisma));
  // porte du bot réglée : les messages partent tout de suite (ADR 0036)
  const postsNow = botDoor() !== null;
  const recruitRoles = roleList(values.recruitRoleIds);
  // seulement les rôles suivis par un grade, plus ceux déjà cochés pour ne rien perdre en silence
  const ticketRoles = roles.filter((r) => r.grade || recruitRoles.includes(r.id));
  const familyRole = roles.find((r) => r.id === values.familyRoleId) ?? null;

  return (
    <>
      <PageTitle title="Réglages" />

      <SubNav
        clock
        base="/gestion/reglages"
        current={view}
        items={[
          { key: 'discord', label: 'Discord' },
          { key: 'messages', label: 'Messages Discord' },
          { key: 'recrutement', label: 'Recrutement' },
          { key: 'arrivees', label: 'Arrivées et départs' },
          { key: 'reglement', label: 'Règlement' },
          { key: 'remuneration', label: 'Rémunération' },
          ...(manageQuotas ? [{ key: 'quotas', label: 'Quotas' }] : []),
          ...(backup ? [{ key: 'sauvegarde', label: 'Sauvegarde' }] : []),
        ]}
      />

      {view === 'discord' && (
        <ActionForm action={saveSettings} submit="Enregistrer les réglages" reset={false}>
          {GROUPS.map((group) => (
            <Section key={group.title} title={group.title}>
              <Help>{group.help}</Help>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.keys.map((key) => (
                  <Field key={key} label={SETTINGS[key].label}>
                    {ROLE_KEYS.includes(key) && roles.length > 0 ? (
                      <Select
                        name={key}
                        placeholder="Aucun"
                        defaultValue={values[key]}
                        options={[
                          ...roles.map((r) => ({ value: r.id, label: `@${r.name}` })),
                          // Rôle réglé mais plus sur le serveur : gardé pour ne pas l'effacer en silence.
                          ...(values[key] && !roles.some((r) => r.id === values[key])
                            ? [{ value: values[key], label: `Rôle inconnu (${values[key]})` }]
                            : []),
                        ]}
                      />
                    ) : (
                      <input
                        name={key}
                        defaultValue={values[key]}
                        inputMode="numeric"
                        placeholder="Ex. 1234567890123456789"
                        className={inputClass}
                      />
                    )}
                  </Field>
                ))}
              </div>
            </Section>
          ))}
        </ActionForm>
      )}

      {view === 'recrutement' && (
        <>
          <ActionForm action={saveSettings} submit="Enregistrer" reset={false}>
            <Section title="Tickets de recrutement">
              <Help>
                Le bouton « Candidater » ouvre le formulaire sur Discord, puis un salon privé dans
                la catégorie des tickets, visible par le candidat et les rôles cochés. Une personne
                n’a qu’un ticket ouvert à la fois. Le bot doit avoir le droit « Gérer les salons ».
              </Help>
              <div className="grid gap-4 sm:grid-cols-2">
                {(['recruitPanelChannelId', 'recruitCategoryId'] as const).map((key) => (
                  <Field key={key} label={SETTINGS[key].label}>
                    <input
                      name={key}
                      defaultValue={values[key]}
                      inputMode="numeric"
                      placeholder="Ex. 1234567890123456789"
                      className={inputClass}
                    />
                  </Field>
                ))}
                <Field label={SETTINGS.recruitPanelTitle.label}>
                  <input
                    name="recruitPanelTitle"
                    defaultValue={values.recruitPanelTitle}
                    maxLength={SETTINGS.recruitPanelTitle.max}
                    className={inputClass}
                  />
                </Field>
                <Field label={SETTINGS.recruitButtonLabel.label}>
                  <input
                    name="recruitButtonLabel"
                    defaultValue={values.recruitButtonLabel}
                    maxLength={SETTINGS.recruitButtonLabel.max}
                    className={inputClass}
                  />
                </Field>
                <Field label={SETTINGS.recruitButtonStyle.label}>
                  <Select
                    name="recruitButtonStyle"
                    defaultValue={values.recruitButtonStyle}
                    options={BUTTON_STYLES}
                  />
                </Field>
                <Field label={SETTINGS.recruitPanelBody.label}>
                  <textarea
                    name="recruitPanelBody"
                    defaultValue={values.recruitPanelBody}
                    maxLength={SETTINGS.recruitPanelBody.max}
                    rows={3}
                    className={textareaClass}
                  />
                </Field>
              </div>
              <h3 className="mt-6 mb-3 text-[0.95rem] text-ink">{SETTINGS.recruitRoleIds.label}</h3>
              {/* champ vide : aucune case cochée efface la liste au lieu de la laisser telle quelle */}
              <input type="hidden" name="recruitRoleIds" value="" />
              {ticketRoles.length === 0 ? (
                <Empty>
                  {roles.length === 0
                    ? 'Les rôles arrivent quand le bot est en ligne.'
                    : 'Aucun grade n’est lié à un rôle Discord.'}
                </Empty>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {ticketRoles.map((role) => (
                    <li key={role.id}>
                      <label className="flex h-12 cursor-pointer items-center gap-3 border border-line bg-ground/40 px-3.5 transition-[background-color,border-color] duration-150 hover:bg-line/50 has-[:checked]:border-ink">
                        <input
                          type="checkbox"
                          name="recruitRoleIds"
                          value={role.id}
                          defaultChecked={recruitRoles.includes(role.id)}
                          className="size-[1.125rem] shrink-0 cursor-pointer accent-ink"
                        />
                        <span className="min-w-0 truncate text-[0.95rem]">@{role.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </ActionForm>
          <Section title="Message du bouton">
            <Help>
              {panelPending
                ? 'Demandé : le bot le poste dans la minute.'
                : 'Poste le message avec son bouton dans le salon du bouton. À refaire après un changement du texte ou de la couleur : l’ancien message est à supprimer à la main.'}
            </Help>
            <ActionForm
              action={publishRecruitPanel}
              submit="Publier le bouton"
              success={postsNow ? 'Publié.' : 'Demandé au bot.'}
              reset={false}
              variant="ghost"
            >
              {null}
            </ActionForm>
          </Section>
        </>
      )}

      {view === 'arrivees' && (
        <>
          <Section title="Mots à insérer">
            <Help>
              À écrire tels quels dans les lignes des cartes : chacun est remplacé au moment du
              message.
            </Help>
            <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[auto_1fr]">
              {GREETING_PLACEHOLDERS.map((p) => (
                <div key={p.key} className="contents">
                  <dt>
                    <code className="rounded-full bg-white/[0.05] px-2.5 py-1 font-mono text-[0.8rem] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
                      {`{${p.key}}`}
                    </code>
                  </dt>
                  <dd className="self-center text-mute">{p.help}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <ActionForm action={saveSettings} submit="Enregistrer" reset={false}>
            {GREETING_GROUPS.map(({ title, channel, lines }) => (
              <Section key={title} title={title}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={SETTINGS[channel].label}>
                    <input
                      name={channel}
                      defaultValue={values[channel]}
                      inputMode="numeric"
                      placeholder="Vide : pas de message"
                      className={inputClass}
                    />
                  </Field>
                  {/* limite du navigateur doublée : il compte une lettre spéciale (𝔞, 𝕮) pour deux,
                      le site recompte en vraies lettres */}
                  {lines.map((key) => (
                    <Field key={key} label={SETTINGS[key].label}>
                      <input
                        name={key}
                        defaultValue={values[key]}
                        maxLength={SETTINGS[key].max * 2}
                        className={inputClass}
                      />
                    </Field>
                  ))}
                </div>
              </Section>
            ))}
            <Section title="Cartes">
              <Help>
                Sous chaque message, une image : une photo de la banque au hasard, l’avatar de la
                personne, le grand titre et la ligne choisis plus haut, puis cette ligne dorée (de
                la couleur des messages).
              </Help>
              <Field label={SETTINGS.greetingCardFooter.label}>
                <input
                  name="greetingCardFooter"
                  defaultValue={values.greetingCardFooter}
                  maxLength={SETTINGS.greetingCardFooter.max * 2}
                  className={inputClass}
                />
              </Field>
            </Section>
          </ActionForm>
          <Section title="Tester l’arrivée et le départ">
            <Help>
              Le bot poste les deux messages, marqués « [Test] », dans leurs salons
              {postsNow ? '' : ' dans la minute'}, à ton nom et sans prévenir personne.{' '}
              {'{membres}'} et {'{serveur}'} y prennent des valeurs d’exemple.
            </Help>
            <ActionForm
              action={sendGreetingTest}
              submit="Envoyer un test"
              success={postsNow ? 'Envoyé.' : 'Demandé au bot.'}
              reset={false}
              variant="ghost"
            >
              {null}
            </ActionForm>
          </Section>
        </>
      )}

      {view === 'reglement' && (
        <>
          <ActionForm action={saveSettings} submit="Enregistrer" reset={false}>
            <Section title="Règlement">
              <Help>
                Le bouton sous le règlement donne le rôle choisi. Sur Discord, laisse ce rôle
                seulement à ce bouton, et place le rôle du bot au-dessus (droit « Gérer les rôles
                »).
              </Help>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={SETTINGS.rulesChannelId.label}>
                  <input
                    name="rulesChannelId"
                    defaultValue={values.rulesChannelId}
                    inputMode="numeric"
                    placeholder="Ex. 1234567890123456789"
                    className={inputClass}
                  />
                </Field>
                <Field label={SETTINGS.rulesRoleId.label}>
                  {roles.length > 0 ? (
                    <Select
                      name="rulesRoleId"
                      placeholder="Aucun"
                      defaultValue={values.rulesRoleId}
                      options={[
                        ...roles.map((r) => ({ value: r.id, label: `@${r.name}` })),
                        ...(values.rulesRoleId && !roles.some((r) => r.id === values.rulesRoleId)
                          ? [
                              {
                                value: values.rulesRoleId,
                                label: `Rôle inconnu (${values.rulesRoleId})`,
                              },
                            ]
                          : []),
                      ]}
                    />
                  ) : (
                    <input
                      name="rulesRoleId"
                      defaultValue={values.rulesRoleId}
                      inputMode="numeric"
                      placeholder="Ex. 1234567890123456789"
                      className={inputClass}
                    />
                  )}
                </Field>
                <Field label={SETTINGS.rulesButtonLabel.label}>
                  <input
                    name="rulesButtonLabel"
                    defaultValue={values.rulesButtonLabel}
                    maxLength={SETTINGS.rulesButtonLabel.max}
                    className={inputClass}
                  />
                </Field>
                <Field label={SETTINGS.rulesButtonStyle.label}>
                  <Select
                    name="rulesButtonStyle"
                    defaultValue={values.rulesButtonStyle}
                    options={BUTTON_STYLES}
                  />
                </Field>
              </div>
              <div className="mt-4 grid gap-4">
                <Field label={SETTINGS.rulesTitle.label}>
                  <input
                    name="rulesTitle"
                    defaultValue={values.rulesTitle}
                    maxLength={SETTINGS.rulesTitle.max}
                    className={inputClass}
                  />
                </Field>
                <Field label={SETTINGS.rulesBody.label}>
                  <textarea
                    name="rulesBody"
                    defaultValue={values.rulesBody}
                    maxLength={SETTINGS.rulesBody.max}
                    rows={18}
                    className={textareaClass}
                  />
                </Field>
              </div>
            </Section>
          </ActionForm>
          <Section title="Message du règlement">
            <Help>
              Poste le règlement avec son bouton. À refaire après un changement du texte : l’ancien
              message est à supprimer à la main.
            </Help>
            <ActionForm
              action={publishRules}
              submit="Publier le règlement"
              success={postsNow ? 'Publié.' : 'Demandé au bot.'}
              reset={false}
              variant="ghost"
            >
              {null}
            </ActionForm>
          </Section>
        </>
      )}

      {view === 'remuneration' && (
        <>
          <ActionForm action={saveSettings} submit="Enregistrer" reset={false}>
            <Section title="Part des membres">
              <Help>
                Pour une vente : sur le bénéfice (somme reçue moins le prix d’achat). Pour un
                braquage ou une action : sur le gain. Partagé entre les participants.
              </Help>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {PAY_KEYS.map((key) => (
                  <Field key={key} label={`${SETTINGS[key].label} (%)`}>
                    <input
                      name={key}
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={values[key]}
                      className={inputClass}
                    />
                  </Field>
                ))}
              </div>
            </Section>
          </ActionForm>
          <Section title="Prix d’achat">
            <Help>
              Moyenne des transacs « On récupère » d’un seul objet ; sans achat, le prix moyen du
              Stock.
            </Help>
            {costs.length === 0 ? (
              <Empty>Aucun prix connu.</Empty>
            ) : (
              <Table head={['Objet', 'Prix à l’unité']} minWidth={360}>
                {costs.map((c) => (
                  <tr key={c.name}>
                    <th scope="row" className="text-left font-normal text-ink">
                      {c.name}
                    </th>
                    <td className="tabular-nums">{dollars(Math.round(c.cost))}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Section>
        </>
      )}

      {view === 'quotas' && (
        <Section title="Quotas par grade">
          <Help>
            Objectif de la semaine pour chaque grade (0 = pas de quota). Le dimanche à minuit, un
            avertissement est posé tout seul à chaque membre actif qui ne les a pas faits.
          </Help>
          {grades.length === 0 ? (
            <Empty>Ajoute d’abord des grades dans « Le conseil des Accès ».</Empty>
          ) : (
            <form action={saveQuotas} className="flex flex-col gap-5">
              <Table head={['Grade', ...QUOTAS.map((q) => q.label)]}>
                {grades.map((g) => (
                  <tr key={g.id}>
                    <th scope="row" className="text-left font-normal text-ink">
                      {g.name}
                    </th>
                    {QUOTAS.map((q) => (
                      <td key={q.key}>
                        <input
                          name={`${q.field}:${g.id}`}
                          type="number"
                          min={0}
                          defaultValue={g[q.field]}
                          aria-label={`${g.name} : ${q.label}`}
                          className={`${inputClass} h-10 w-28`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </Table>
              <div>
                <Submit>Enregistrer les quotas</Submit>
              </div>
            </form>
          )}
        </Section>
      )}

      {view === 'messages' && (
        <ActionForm
          action={saveSettings}
          submit="Enregistrer les messages"
          success="Messages enregistrés."
          reset={false}
        >
          <Section title="Messages Discord">
            <Help>
              Le texte que le bot poste sur Discord. Les mots entre accolades sont remplacés au
              moment de l’envoi ; une ligne qui reste vide disparaît, et un champ vidé revient au
              format d’origine. **Texte** s’écrit en gras sur Discord.
            </Help>
            <MessageEditor
              initial={Object.fromEntries(MESSAGE_KEYS.map((k) => [k, values[k]])) as MessageValues}
              creator={account.username}
              role={familyRole && { name: familyRole.name, color: familyRole.color }}
            />
          </Section>
        </ActionForm>
      )}

      {view === 'sauvegarde' && backup && (
        <Section title="Sauvegarde">
          <Help>
            Chaque jour vers 7 h, toutes les données partent dans un dépôt GitHub privé (fiche
            0021). Le bouton en envoie une tout de suite, par exemple avant une grosse modification.
          </Help>
          {backup.repo ? (
            <>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="text-mute">Dépôt</dt>
                <dd className="text-ink">{backup.repo}</dd>
                <dt className="text-mute">Dernière sauvegarde</dt>
                <dd className="text-ink">
                  {backup.lastAt ? WHEN.format(backup.lastAt) : 'aucune pour l’instant'}
                </dd>
                {backup.lastError && (
                  <>
                    <dt className="text-mute">Dernier échec</dt>
                    <dd className="text-danger">
                      {WHEN.format(backup.lastError.at)} : {backup.lastError.message}
                    </dd>
                  </>
                )}
              </dl>
              <ActionForm
                action={backupNow}
                submit="Sauvegarder maintenant"
                success="Sauvegarde envoyée."
                reset={false}
                variant="ghost"
                className="mt-3"
              >
                {null}
              </ActionForm>
            </>
          ) : (
            <p className="text-sm text-danger">
              Non configurée : il manque les variables BACKUP_GITHUB_REPO et BACKUP_GITHUB_TOKEN
              dans Coolify (ou l’une est invalide).
            </p>
          )}
        </Section>
      )}
    </>
  );
}
