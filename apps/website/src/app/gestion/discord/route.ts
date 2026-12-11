import { redirect } from 'next/navigation';
import { authorizeUrl, readDiscordLoginConfig } from '@/server/discord-login';
import { issueDiscordState } from '@/server/discord-state';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** « Se connecter avec Discord » : part vers Discord avec un jeton `state` (ADR 0018). */
export async function GET() {
  const config = readDiscordLoginConfig(process.env);
  if (!config) redirect('/gestion/connexion?discord=indisponible');
  redirect(authorizeUrl(config, await issueDiscordState()));
}
