import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '@/components/gestion/Panel';
import { LoginForm } from '@/components/gestion/forms';
import { primaryButtonClass } from '@/components/gestion/styles';
import { readDiscordLoginConfig } from '@/server/discord-login';
import { currentAccount } from '@/server/session';
import { cn } from '@/utils/cn';

export const metadata: Metadata = { title: 'Connexion', robots: { index: false } };

/** Raison d'un retour de Discord sans connexion (ADR 0018). */
const DISCORD_MESSAGES: Record<string, string> = {
  annule: 'Connexion Discord annulée.',
  refus: 'La connexion Discord a expiré. Réessaie.',
  serveur: 'Ce compte Discord n’est pas sur le serveur de la famille.',
  role: 'Ce compte Discord n’a pas le rôle d’accès à la gestion.',
  erreur: 'Discord ne répond pas. Réessaie dans un instant.',
  indisponible: 'La connexion par Discord n’est pas activée.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string | string[] }>;
}) {
  if (await currentAccount()) redirect('/gestion');
  const { discord } = await searchParams;
  const message = typeof discord === 'string' ? DISCORD_MESSAGES[discord] : undefined;
  const discordEnabled = readDiscordLoginConfig(process.env) !== null;
  return (
    <AuthPanel title="Connexion">
      {message && (
        <p role="alert" className="mb-6 text-sm text-danger">
          {message}
        </p>
      )}
      {discordEnabled && (
        <>
          {/* Lien simple : la route part vers Discord, ce n'est pas une page de l'application. */}
          <a href="/gestion/discord" className={cn(primaryButtonClass, 'w-full')}>
            Se connecter avec Discord
          </a>
          <p className="my-8 flex items-center gap-4 text-xs uppercase tracking-[0.18em] text-mute before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            ou avec un mot de passe
          </p>
        </>
      )}
      <LoginForm secondary={discordEnabled} />
    </AuthPanel>
  );
}
