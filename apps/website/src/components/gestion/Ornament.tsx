import Image from 'next/image';
import { brandArt } from '@/config/assets';
import { cn } from '@/utils/cn';

/** Filet doré à losange central (image fournie), largeur réglée par `className`. */
export function Ornament({ className = 'w-36' }: { className?: string }) {
  return (
    <Image
      src={brandArt.divider}
      alt=""
      aria-hidden
      width={640}
      height={58}
      className={cn('h-auto select-none', className)}
    />
  );
}
