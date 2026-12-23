import 'server-only';
import { recruitmentDecideRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { decide } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** « Accepter » ou « Refuser » dans un ticket : le site vérifie les rôles (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentDecideRequestSchema, (data, prisma) =>
    decide(prisma, data),
  );
}
