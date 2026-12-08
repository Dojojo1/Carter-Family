import type { Metadata } from 'next';
import Link from 'next/link';
import { saveSettings } from '@/app/gestion/settings-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Field, Help } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { managementBanners } from '@/config/assets';
import { requireAccount, requireDatabase } from '@/server/session';
import { readSettings, SETTINGS, type SettingKey } from '@/server/settings';

export const metadata: Metadata = { title: 'Réglages' };

const GROUPS: { title: string; help: string; keys: SettingKey[] }[] = [
  {
    title: 'Justifications',
    help: 'Nombre d’objets non expliqués toléré avant qu’un écart apparaisse dans Justifications.',
    keys: ['tolerance'],
  },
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
      <PageHero photos={[managementBanners.bureau]} title="Réglages">
        Tout ce qui se règle sans toucher au code. Les entrepôts et leurs salons se règlent dans{' '}
        <Link href="/gestion/stock" className="text-or underline-offset-4 hover:underline">
          Stock
        </Link>
        , les grades dans{' '}
        <Link href="/gestion/conseil" className="text-or underline-offset-4 hover:underline">
          Le conseil des Accès
        </Link>
        .
      </PageHero>

      <ActionForm action={saveSettings} submit="Enregistrer les réglages" reset={false}>
        {GROUPS.map((group) => (
          <Section key={group.title} title={group.title}>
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
