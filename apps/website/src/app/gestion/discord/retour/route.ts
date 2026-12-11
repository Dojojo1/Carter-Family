import type { NextRequest } from 'next/server';
import { redirect } from 'next/navigation';
import { signInWithDiscord } from '@/server/discord-account';
import { readDiscordLoginConfig, readGuildMember } from '@/server/discord-login';
import { consumeDiscordState } from '@/server/discord-state';
import { openSession, requireDatabase } from '@/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Outcome = 'ok' | 'annule' | 'refus' | 'serveur' | 'role' | 'erreur' | 'indisponible';

/** Retour de Discord : vérifie le `state`, lit le membre du serveur, ouvre la session (ADR 0018). */
async function signIn(request: NextRequest): Promise<Outcome> {
  const config = readDiscordLoginConfig(process.env);
  if (!config) return 'indisponible';
  const params = request.nextUrl.searchParams;
  if (!(await consumeDiscordState(params.get('state')))) return 'refus';
  // La personne a fermé ou refusé la fenêtre Discord.
  if (params.get('error')) return 'annule';
  const code = params.get('code');
  if (!code || code.length > 200) return 'refus';
  try {
    const player = await readGuildMember(config, code);
    if (!player) return 'serveur';
    const result = await signInWithDiscord(requireDatabase(), player, config.accessRoleId);
    if ('refused' in result) return result.refused;
    await openSession(result.accountId);
    return 'ok';
  } catch {
    // Ni jeton, ni code, ni réponse de Discord dans les journaux.
    console.error('Discord sign-in failed.');
    return 'erreur';
  }
}

export async function GET(request: NextRequest) {
  const outcome = await signIn(request);
  redirect(outcome === 'ok' ? '/gestion' : `/gestion/connexion?discord=${outcome}`);
}
