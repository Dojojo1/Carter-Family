import { count, dollars } from '@/config/management-labels';
import { cn } from '@/utils/cn';

/** Nombre grisé quand il vaut zéro, pour que ce qui a été fait ressorte. */
export function Cell({ value, money = false }: { value: number; money?: boolean }) {
  return (
    <td className={cn('tabular-nums', value === 0 ? 'text-mute/60' : 'text-ink')}>
      {money ? dollars(value) : count(value)}
    </td>
  );
}

/** Nombre suivi d'un quota : vert s'il est atteint, rouge sinon ; normal sans quota. */
export function QuotaCell({ value, target }: { value: number; target: number }) {
  if (target === 0) return <Cell value={value} />;
  return (
    <td className="whitespace-nowrap tabular-nums">
      <span className={value >= target ? 'text-ok' : 'text-danger'}>{count(value)}</span>
      <span className="text-mute"> / {count(target)}</span>
    </td>
  );
}
