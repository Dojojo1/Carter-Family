import 'server-only';
import { getDatabase } from '@/server/database';
import { readReadiness } from '@/server/readiness';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const readiness = await readReadiness(getDatabase());
    return Response.json(readiness, { status: readiness.status === 'ready' ? 200 : 503 });
  } catch {
    return Response.json({ status: 'not_ready', checks: { database: 'down' } }, { status: 503 });
  }
}
