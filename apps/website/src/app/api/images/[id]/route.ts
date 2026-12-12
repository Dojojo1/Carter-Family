import 'server-only';
import { currentAccount, requireDatabase } from '@/server/session';

export const runtime = 'nodejs';

/**
 * Images stockées en base. Celles de la banque de photos et des portraits sont publiques : la
 * vitrine les montre (ADR 0020). Les autres (profils, coffres, contrats) restent réservées aux
 * comptes connectés.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{1,64}$/i.test(id)) return new Response(null, { status: 404 });
  const prisma = requireDatabase();
  // Liens d'abord, sans les octets : une image privée n'est lue qu'une fois la session vérifiée.
  const links = await prisma.image.findUnique({
    where: { id },
    select: {
      sitePhoto: { select: { id: true } },
      siteThumb: { select: { id: true } },
      portrait: { select: { id: true } },
    },
  });
  const isPublic = Boolean(links && (links.sitePhoto || links.siteThumb || links.portrait));
  // Même réponse pour une image absente ou privée tant que la personne n'est pas connectée.
  if (!isPublic && !(await currentAccount())) return new Response(null, { status: 401 });
  const image =
    links && (await prisma.image.findUnique({ where: { id }, select: { mime: true, data: true } }));
  if (!image) return new Response(null, { status: 404 });
  return new Response(Buffer.from(image.data), {
    headers: {
      'content-type': image.mime,
      'cache-control': `${isPublic ? 'public' : 'private'}, max-age=86400, immutable`,
      'x-content-type-options': 'nosniff',
    },
  });
}
