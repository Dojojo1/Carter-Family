import 'server-only';
import {
  discordChannelsSyncRequestSchema,
  type DiscordChannelsSyncResponse,
} from '@carter-family/contracts';
import { changed } from '@/server/live';
import { handleBotRequest } from '@/server/bot-request';
import { syncWarehouseChannels } from '@/server/stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot envoie les salons texte du serveur ; chaque salon « entrepot » ou « logs_ » a son coffre (ADR 0014). */
export async function PUT(request: Request) {
  return handleBotRequest(
    request,
    discordChannelsSyncRequestSchema,
    async ({ channels }, prisma): Promise<DiscordChannelsSyncResponse> => {
      const synced = await syncWarehouseChannels(prisma, channels);
      changed('/gestion', 'layout');
      return { status: 'ok', ...synced };
    },
  );
}
