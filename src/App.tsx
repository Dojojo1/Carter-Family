/**
 * Aperçu Vite : cet environnement ne sert qu'un seul fichier HTML (dist/index.html).
 * L'application Next.js, elle, est servie par `src/app/page.tsx` (voir DESIGN.md).
 * Les deux partagent exactement les mêmes composants et les mêmes contenus.
 */
import { Vitrine } from "@/components/Vitrine";
import { getVitrineContent } from "@/lib/vitrine";

export default function App() {
  return <Vitrine content={getVitrineContent()} />;
}
