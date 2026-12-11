import { discordSnowflakeSchema } from '@carter-family/contracts';
import { z } from 'zod';

/**
 * Connexion par Discord (ADR 0018) : OAuth2 écrit à la main, scopes `identify` et
 * `guilds.members.read`. Le jeton Discord ne sert qu'à lire le membre du serveur : il n'est ni
 * stocké ni journalisé.
 */

const DISCORD_API = 'https://discord.com/api/v10';
const TIMEOUT_MS = 10_000;
export const DISCORD_CALLBACK_PATH = '/gestion/discord/retour';

const configSchema = z.object({
  DISCORD_CLIENT_ID: discordSnowflakeSchema,
  DISCORD_CLIENT_SECRET: z.string().min(1),
  DISCORD_GUILD_ID: discordSnowflakeSchema,
  DISCORD_ACCESS_ROLE_ID: discordSnowflakeSchema,
  SITE_URL: z.url().refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    );
  }),
});

export type DiscordLoginConfig = {
  clientId: string;
  clientSecret: string;
  guildId: string;
  accessRoleId: string;
  redirectUri: string;
};

/** Configuration complète et valide, sinon `null` : le bouton Discord n'apparaît pas. */
export function readDiscordLoginConfig(
  environment: Readonly<Record<string, string | undefined>>,
): DiscordLoginConfig | null {
  const parsed = configSchema.safeParse(environment);
  if (!parsed.success) return null;
  const env = parsed.data;
  return {
    clientId: env.DISCORD_CLIENT_ID,
    clientSecret: env.DISCORD_CLIENT_SECRET,
    guildId: env.DISCORD_GUILD_ID,
    accessRoleId: env.DISCORD_ACCESS_ROLE_ID,
    redirectUri: new URL(DISCORD_CALLBACK_PATH, env.SITE_URL).toString(),
  };
}

export function authorizeUrl(config: DiscordLoginConfig, state: string) {
  const url = new URL('https://discord.com/oauth2/authorize');
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'identify guilds.members.read',
    state,
    prompt: 'none',
  }).toString();
  return url.toString();
}

const tokenSchema = z.object({ access_token: z.string().min(1) });

const guildMemberSchema = z.object({
  user: z.object({
    id: discordSnowflakeSchema,
    username: z.string().min(1).max(64),
    global_name: z.string().max(64).nullish(),
  }),
  nick: z.string().max(64).nullish(),
  roles: z.array(discordSnowflakeSchema).max(250),
});

export type DiscordGuildMember = {
  userId: string;
  /** Surnom sur le serveur, sinon nom affiché, sinon nom d'utilisateur. */
  displayName: string;
  roles: string[];
};

/**
 * Échange le code contre un jeton puis lit le membre du serveur. `null` si la personne n'est pas
 * sur le serveur. Lève une erreur sans détail si Discord refuse ou ne répond pas.
 */
export async function readGuildMember(
  config: DiscordLoginConfig,
  code: string,
): Promise<DiscordGuildMember | null> {
  const tokenResponse = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!tokenResponse.ok) throw new Error('Discord token exchange failed');
  const { access_token: accessToken } = tokenSchema.parse(await tokenResponse.json());

  const memberResponse = await fetch(`${DISCORD_API}/users/@me/guilds/${config.guildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  if (memberResponse.status === 404) return null;
  if (!memberResponse.ok) throw new Error('Discord member lookup failed');
  const member = guildMemberSchema.parse(await memberResponse.json());
  const displayName = (member.nick || member.user.global_name || member.user.username).trim();
  return { userId: member.user.id, displayName, roles: member.roles };
}

/** Grade d'un joueur : celui dont le rôle Discord est le plus haut parmi ses rôles. */
export function topGrade<T extends { rolePosition: number }>(grades: readonly T[]): T | null {
  return grades.reduce<T | null>(
    (best, grade) => (!best || grade.rolePosition > best.rolePosition ? grade : best),
    null,
  );
}

/**
 * Grade après une connexion Discord : le grade du rôle le plus haut ; sans rôle relié, un grade venu
 * de Discord est retiré et un grade donné à la main sur le site est gardé.
 */
export function gradeAfterLogin(
  top: { id: string } | null,
  current: { id: string; fromDiscord: boolean } | null,
) {
  if (top) return top.id;
  return current && !current.fromDiscord ? current.id : null;
}

/** Noms RP essayés pour un nouveau membre : le nom, puis « nom 2 », « nom 3 »… */
export function nameCandidates(name: string, count = 20) {
  const base = name.slice(0, 76) || 'Membre';
  return [base, ...Array.from({ length: count - 1 }, (_, i) => `${base} ${i + 2}`)];
}
