import 'server-only';
import {
  discordMembersSyncRequestSchema,
  type DiscordMembersSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { accessRoleId, syncDiscordMembers } from '@/server/discord-members';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Jusqu'à 5 000 membres avec leurs rôles.
const MAX_MEMBERS_BYTES = 2 * 1024 * 1024;

/** Le bot envoie tous les membres du serveur et leurs rôles (ADR 0019). */
export async function PUT(request: Request) {
  const result = await readBotRequest(request, discordMembersSyncRequestSchema, MAX_MEMBERS_BYTES);
  if (result.failure) return result.failure;
  let summary: { linked: number; revoked: number };
  try {
    summary = await syncDiscordMembers(
      result.prisma,
      result.data.members,
      accessRoleId(process.env),
    );
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
  revalidatePath('/gestion', 'layout');
  const response: DiscordMembersSyncResponse = { status: 'ok', ...summary };
  return Response.json(response);
}
