/** Filet ornemental : deux traits qui s'estompent vers l'extérieur et un losange central. */
export function Ornament({ className = 'w-36' }: { className?: string }) {
  return (
    <span aria-hidden className={`flex items-center gap-1.5 ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current" />
      <span className="size-1 rounded-full bg-current" />
      <span className="size-2 rotate-45 border border-current" />
      <span className="size-1 rounded-full bg-current" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current" />
    </span>
  );
}
