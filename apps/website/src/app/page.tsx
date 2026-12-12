import { Vitrine } from '@/components/Vitrine';
import { getLiveVitrineContent } from '@/server/vitrine';

/** Les photos sont tirées au hasard dans la banque à chaque visite (ADR 0020). */
export const dynamic = 'force-dynamic';

/**
 * Page d'accueil Next.js (composant serveur).
 * Les contenus sont préparés ici puis transmis à l'expérience cliente.
 */
export default async function VitrinePage() {
  return <Vitrine content={await getLiveVitrineContent()} />;
}
