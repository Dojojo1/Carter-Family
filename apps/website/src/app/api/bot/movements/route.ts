import 'server-only';
import { registreMovementSchema, type RegistreMovementResponse } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { changed } from '@/server/live';
import { recordRegistreMovement } from '@/server/stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Une ligne de registre d'entrepôt lue par le bot (ADR 0007). Rejouer le même message est sans effet. */
export async function POST(request: Request) {
  return handleBotRequest(
    request,
    registreMovementSchema,
    async (movement, prisma): Promise<RegistreMovementResponse> => {
      const status = await recordRegistreMovement(prisma, movement);
      if (status === 'recorded') changed();
      return { status };
    },
  );
}
