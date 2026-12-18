import { liveVersion } from '@/server/live';
import { hasSession } from '@/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Numéro de version des données (ADR 0025), demandé toutes les 5 s par les pages de la gestion. */
export async function GET() {
  if (!(await hasSession())) return new Response(null, { status: 401 });
  return new Response(String(liveVersion()), {
    headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' },
  });
}
