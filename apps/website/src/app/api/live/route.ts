import { liveVersion, markSeen } from '@/server/live';
import { sessionAccountId } from '@/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Numéro de version des données (ADR 0025), demandé toutes les 5 s par les pages de la gestion.
 * Le compte qui le demande est noté en ligne (ADR 0031).
 */
export async function GET() {
  const accountId = await sessionAccountId();
  if (!accountId) return new Response(null, { status: 401 });
  markSeen(accountId);
  return new Response(String(liveVersion()), {
    headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' },
  });
}
