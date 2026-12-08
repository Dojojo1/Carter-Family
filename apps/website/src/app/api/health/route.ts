import type { HealthResponse } from '@carter-family/contracts';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok', service: 'website' } satisfies HealthResponse);
}
