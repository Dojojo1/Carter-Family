import 'server-only';
import { registreMovementSchema, type RegistreMovementResponse } from '@carter-family/contracts';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { recordRegistreMovement } from '@/server/stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Une ligne de registre d'entrepôt lue par le bot (ADR 0007). Rejouer le même message est sans effet. */
export async function POST(request: Request) {
  const result = await readBotRequest(request, registreMovementSchema);
  if (result.failure) return result.failure;
  let status: RegistreMovementResponse['status'];
  try {
    status = await recordRegistreMovement(result.prisma, result.data);
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
  const response: RegistreMovementResponse = { status };
  return Response.json(response);
}
