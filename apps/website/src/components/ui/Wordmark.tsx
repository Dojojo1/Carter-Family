/* eslint-disable @next/next/no-img-element -- images déjà en WebP, fondu et repli gérés ici ; next/image casserait l’animation 3D */
import type { Brand } from '@/config/types';
import { cn } from '@/utils/cn';

/**
 * Signature de la famille.
 * Remplacée par le logo officiel dès que `brand.logo` est renseigné.
 */
export function Wordmark({ brand, className }: { brand: Brand; className?: string }) {
  if (brand.logo) {
    return <img src={brand.logo} alt={brand.name} className={cn('h-8 w-auto', className)} />;
  }
  const [first = '', second = ''] = brand.name.split(' ');
  return (
    <span
      className={cn(
        'inline-flex items-baseline gap-[0.55em] whitespace-nowrap font-display uppercase',
        className,
      )}
    >
      <span className="text-[1.05em] font-medium tracking-[0.3em]">{first}</span>
      <span className="font-sans text-[0.6em] font-light tracking-[0.5em] text-or">{second}</span>
    </span>
  );
}
