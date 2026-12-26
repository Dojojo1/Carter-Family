import 'server-only';
import { registreCheckedRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { markRegistreChecked } from '@/server/stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Salon de registre relu jusqu'à ce message par « Relire les registres » (ADR 0039). */
export async function POST(request: Request) {
  return handleBotRequest(request, registreCheckedRequestSchema, (data, prisma) =>
    markRegistreChecked(prisma, data),
  );
}
