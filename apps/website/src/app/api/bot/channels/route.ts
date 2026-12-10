import 'server-only';
import {
  discordChannelsSyncRequestSchema,
  type DiscordChannelsSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { syncWarehouseChannels } from '@/server/stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot envoie les salons texte du serveur ; chaque salon « entrepot » a son coffre (ADR 0014). */
export async function PUT(request: Request) {
  const result = await readBotRequest(request, discordChannelsSyncRequestSchema);
  if (result.failure) return result.failure;
  let synced: Awaited<ReturnType<typeof syncWarehouseChannels>>;
  try {
    synced = await syncWarehouseChannels(result.prisma, result.data.channels);
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
  revalidatePath('/gestion', 'layout');
  const response: DiscordChannelsSyncResponse = { status: 'ok', ...synced };
  return Response.json(response);
}
