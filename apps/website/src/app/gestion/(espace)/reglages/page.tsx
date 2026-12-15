import type { Metadata } from 'next';
import { backupNow, saveSettings } from '@/app/gestion/settings-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Field, Help } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { backupStatus } from '@/server/backup-run';
import { requireAccount, requireDatabase } from '@/server/session';
import { readSettings, SETTINGS, type SettingKey } from '@/server/settings';

export const metadata: Metadata = { title: 'Réglages' };

const WHEN = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'full',
  timeStyle: 'short',
});

const GROUPS: { title: string; help: string; keys: SettingKey[] }[] = [
  {
    title: 'Discord',
    help: 'Identifiants copiés depuis Discord (mode développeur : clic droit, « Copier l’identifiant »). Sans salon de l’agenda, les événements famille vont dans le salon des annonces.',
    keys: [
      'memberRoleId',
      'familyRoleId',
      'agendaChannelId',
      'alertChannelId',
      'announceChannelId',
      'personalCategoryId',
    ],
  },
];

export default async function SettingsPage() {
  const account = await requireAccount('settings.manage');
  const prisma = requireDatabase();
  const [values, backup] = await Promise.all([
    readSettings(prisma),
    account.isOwner ? backupStatus(prisma) : null,
  ]);

  return (
    <>
      <PageTitle title="Réglages" />

      <ActionForm action={saveSettings} submit="Enregistrer les réglages" reset={false}>
        {GROUPS.map((group, i) => (
          <Section key={group.title} title={group.title} clock={i === 0}>
            <Help>{group.help}</Help>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.keys.map((key) => (
                <Field key={key} label={SETTINGS[key].label}>
                  <input
                    name={key}
                    defaultValue={values[key]}
                    inputMode="numeric"
                    placeholder={
                      SETTINGS[key].kind === 'snowflake' ? 'Ex. 1234567890123456789' : '0'
                    }
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>
          </Section>
        ))}
      </ActionForm>

      {backup && (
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
