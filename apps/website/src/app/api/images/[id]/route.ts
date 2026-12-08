import 'server-only';
import { currentAccount, requireDatabase } from '@/server/session';

export const runtime = 'nodejs';

/** Images stockées en base, visibles des comptes connectés seulement. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{1,64}$/i.test(id)) return new Response(null, { status: 404 });
  if (!(await currentAccount())) return new Response(null, { status: 401 });
  const image = await requireDatabase().image.findUnique({ where: { id } });
  if (!image) return new Response(null, { status: 404 });
  return new Response(Buffer.from(image.data), {
    headers: {
      'content-type': image.mime,
      'cache-control': 'private, max-age=86400, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
