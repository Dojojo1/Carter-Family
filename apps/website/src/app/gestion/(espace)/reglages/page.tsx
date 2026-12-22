import type { Metadata } from 'next';
import { saveQuotas } from '@/app/gestion/grade-actions';
import { backupNow, saveSettings } from '@/app/gestion/settings-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { MessageEditor, type MessageValues } from '@/components/gestion/MessageEditor';
import { Empty, Field, Help, Select, SubNav, Table } from '@/components/gestion/bits';
import { Submit } from '@/components/gestion/forms';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { backupStatus } from '@/server/backup-run';
import { dollars } from '@/config/management-labels';
import { loadCostTable } from '@/server/pay';
import { can } from '@/server/permissions';
import { QUOTAS } from '@/server/quotas';
import { requireAccount, requireDatabase } from '@/server/session';
import { readSettings, SETTINGS, type SettingKey } from '@/server/settings';
import { AGENDA_MESSAGE_DEFAULTS } from '@/utils/agenda-message';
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
      select: { id: true, name: true, color: true },
    }),
    manageQuotas ? prisma.grade.findMany({ orderBy: { rank: 'asc' } }) : [],
  ]);
  const views = [
    'discord',
    'messages',
    'remuneration',
    ...(manageQuotas ? ['quotas'] : []),
    ...(backup ? ['sauvegarde'] : []),
  ];
  const asked = (await searchParams).vue;
  const view = views.find((v) => v === asked) ?? 'discord';
  const costs = view === 'remuneration' ? await loadCostTable(prisma) : [];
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
