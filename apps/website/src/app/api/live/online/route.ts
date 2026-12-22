import { onlineAccountIds } from '@/server/live';
import { currentAccount, requireDatabase } from '@/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Qui est sur la gestion en ce moment (ADR 0031) : nom RP (sinon nom de compte) et photo. */
export async function GET() {
  if (!(await currentAccount())) return new Response(null, { status: 401 });
  const ids = onlineAccountIds();
  const accounts = ids.length
    ? await requireDatabase().account.findMany({
        where: { id: { in: ids }, accessRevokedAt: null },
        select: {
          id: true,
          username: true,
          member: { select: { rpName: true, avatarId: true } },
        },
      })
    : [];
  const people = accounts
    .map((a) => ({
      id: a.id,
      name: a.member?.rpName ?? a.username,
      avatarId: a.member?.avatarId ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return Response.json(people, { headers: { 'cache-control': 'no-store' } });
}
