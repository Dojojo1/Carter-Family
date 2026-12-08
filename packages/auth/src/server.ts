import type { NextAuthOptions } from 'next-auth';
import DiscordProvider from 'next-auth/providers/discord';
import { z } from 'zod';

const authEnvironmentSchema = z.object({
  NEXTAUTH_SECRET: z.string().min(32),
  DISCORD_CLIENT_ID: z.string().regex(/^\d+$/),
  DISCORD_CLIENT_SECRET: z.string().min(1),
  NEXTAUTH_URL: z.url().refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
    );
  }),
});

export function createDiscordAuthOptions(
  environment: Readonly<Record<string, string | undefined>>,
): NextAuthOptions | null {
  const values = {
    NEXTAUTH_SECRET: environment.NEXTAUTH_SECRET,
    DISCORD_CLIENT_ID: environment.DISCORD_CLIENT_ID,
    DISCORD_CLIENT_SECRET: environment.DISCORD_CLIENT_SECRET,
    NEXTAUTH_URL: environment.NEXTAUTH_URL,
  };
  if (!values.NEXTAUTH_SECRET && !values.DISCORD_CLIENT_ID && !values.DISCORD_CLIENT_SECRET)
    return null;
  const parsed = authEnvironmentSchema.safeParse(values);
  if (!parsed.success) throw new Error('Invalid Discord OAuth configuration');
  const config = parsed.data;
  return {
    secret: config.NEXTAUTH_SECRET,
    session: { strategy: 'jwt' },
    useSecureCookies: config.NEXTAUTH_URL.startsWith('https:'),
    providers: [
      DiscordProvider({
        clientId: config.DISCORD_CLIENT_ID,
        clientSecret: config.DISCORD_CLIENT_SECRET,
        authorization: { params: { scope: 'identify' } },
      }),
    ],
    debug: false,
  };
}
