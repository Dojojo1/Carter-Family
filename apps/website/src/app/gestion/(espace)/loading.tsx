import { cn } from '@/utils/cn';

/**
 * Affiché dès le clic sur un onglet, le temps que le serveur prépare la page : deux cadres vides
 * à la place du contenu, sans pistes néon (elles se redessineraient à l'arrivée de la page). Il n'apparaît qu'après un court instant, pour ne pas clignoter quand la
 * page arrive vite.
 */
export default function Loading() {
  return (
    <div role="status" className="g-loading flex flex-col gap-5">
      <span className="sr-only">Chargement de la page…</span>
      {[5, 3].map((lines, frame) => (
        <div
          key={frame}
          aria-hidden
          // Cadre de section, sans les pistes néon : elles se redessineraient avec la vraie page.
          className="g-glass relative rounded-[0.875rem] px-5 py-6 sm:px-7"
        >
          <div className="border-b border-white/10 pb-4">
            <div className="g-bone h-8 w-56 max-w-[60%]" />
          </div>
          <div className="flex flex-col gap-4 pt-6">
            {Array.from({ length: lines }, (_, i) => (
              <div key={i} className={cn('g-bone h-4', i % 3 === 2 ? 'w-2/3' : 'w-full')} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
