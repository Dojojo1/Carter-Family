import 'server-only';
import NextAuth from 'next-auth';
import { createDiscordAuthOptions } from '@carter-family/auth/server';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';

async function authHandler(
  request: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> },
) {
  try {
    const options = createDiscordAuthOptions(process.env);
    if (!options)
      return Response.json({ error: 'Authentication is not configured' }, { status: 503 });
    return await NextAuth(options)(request, context);
  } catch {
    // Ne jamais sérialiser l'erreur de configuration ou les credentials du fournisseur.
    return Response.json({ error: 'Authentication is unavailable' }, { status: 503 });
  }
}

export { authHandler as GET, authHandler as POST };
