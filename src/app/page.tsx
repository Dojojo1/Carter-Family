import { Vitrine } from "@/components/Vitrine";
import { getVitrineContent } from "@/lib/vitrine";

/**
 * Page d'accueil Next.js (composant serveur).
 * Les contenus sont préparés ici puis transmis à l'expérience cliente.
 */
export default function VitrinePage() {
  return <Vitrine content={getVitrineContent()} />;
}
