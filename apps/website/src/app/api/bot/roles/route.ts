import 'server-only';
import {
  discordRolesSyncRequestSchema,
  type DiscordRolesSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { syncDiscordRoles } from '@/server/discord-roles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot envoie la liste complète des rôles du serveur (ADR 0006). */
export async function PUT(request: Request) {
  const result = await readBotRequest(request, discordRolesSyncRequestSchema);
  if (result.failure) return result.failure;
  try {
    await syncDiscordRoles(result.prisma, result.data.roles);
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
  revalidatePath('/gestion', 'layout');
  const response: DiscordRolesSyncResponse = { status: 'ok', roles: result.data.roles.length };
  return Response.json(response);
}
