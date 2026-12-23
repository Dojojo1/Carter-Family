import 'server-only';
import { can } from '@/server/permissions';
import { currentAccount, requireDatabase } from '@/server/session';
import { canSeeWarehouse } from '@/server/warehouse-access';

export const runtime = 'nodejs';

/**
 * Images stockées en base. Celles de la banque de photos et des portraits sont publiques : la
 * vitrine les montre (ADR 0020). Les autres (profils, coffres, contrats) restent réservées aux
 * comptes connectés ; celle d'un coffre réservé, aux grades qui le voient (ADR 0032) ; celle d'une
 * candidature, à qui voit les candidatures (ADR 0035).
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
      warehouse: { select: { allowedGradeIds: true } },
      applicationPhoto: { select: { id: true } },
    },
  });
  const isPublic = Boolean(links && (links.sitePhoto || links.siteThumb || links.portrait));
  // Même réponse pour une image absente ou privée tant que la personne n'est pas connectée.
  const account = isPublic ? null : await currentAccount();
  if (!isPublic && !account) return new Response(null, { status: 401 });
  // photo d'un coffre réservé à d'autres grades : l'emplacement reste secret (ADR 0032)
  if (account && links?.warehouse && !canSeeWarehouse(account, links.warehouse))
    return new Response(null, { status: 404 });
  if (account && links?.applicationPhoto && !can(account, 'recruitment.view'))
    return new Response(null, { status: 404 });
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
