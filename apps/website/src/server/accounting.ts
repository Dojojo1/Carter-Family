type Entry = {
  kind: 'INCOME' | 'EXPENSE' | 'LAUNDERING';
  money: 'CLEAN' | 'DIRTY';
  amount: number;
  cleanAmount: number | null;
  pending: boolean;
};

/**
 * Totaux d'une liste d'écritures. Un blanchiment n'est ni une entrée ni une sortie : il change de
 * l'argent sale en propre ; la différence est son coût, comptée en sortie. En cours, seul le sale
 * est parti : le propre et le coût comptent à la validation.
 */
export function summarize(entries: Entry[]) {
  let income = 0;
  let expense = 0;
  let clean = 0;
  let dirty = 0;
  for (const e of entries) {
    if (e.kind === 'INCOME') {
      income += e.amount;
      if (e.money === 'CLEAN') clean += e.amount;
      else dirty += e.amount;
    } else if (e.kind === 'EXPENSE') {
      expense += e.amount;
      if (e.money === 'CLEAN') clean -= e.amount;
      else dirty -= e.amount;
    } else if (e.pending) {
      dirty -= e.amount;
    } else {
      const received = e.cleanAmount ?? 0;
      dirty -= e.amount;
      clean += received;
      expense += Math.max(0, e.amount - received);
    }
  }
  return { income, expense, profit: income - expense, clean, dirty };
}

/** Part d'argent propre récupérée sur un blanchiment, en pour cent (arrondi). */
export function launderingRate(dirty: number, clean: number): number {
  return dirty > 0 ? Math.round((clean / dirty) * 100) : 0;
}
