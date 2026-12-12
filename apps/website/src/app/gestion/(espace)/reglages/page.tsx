import type { Metadata } from 'next';
import { saveSettings } from '@/app/gestion/settings-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Field, Help } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { requireAccount, requireDatabase } from '@/server/session';
import { readSettings, SETTINGS, type SettingKey } from '@/server/settings';

export const metadata: Metadata = { title: 'Réglages' };

const GROUPS: { title: string; help: string; keys: SettingKey[] }[] = [
  {
    title: 'Discord',
    help: 'Identifiants copiés depuis Discord (mode développeur : clic droit, « Copier l’identifiant »). Ils serviront quand le bot sera connecté.',
    keys: [
      'memberRoleId',
      'familyRoleId',
      'alertChannelId',
      'announceChannelId',
      'personalCategoryId',
    ],
  },
];

export default async function SettingsPage() {
  await requireAccount('settings.manage');
  const values = await readSettings(requireDatabase());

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
    </>
  );
}
