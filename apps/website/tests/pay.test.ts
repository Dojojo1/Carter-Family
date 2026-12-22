import { describe, expect, it } from 'vitest';
import { averageCosts, payByMember, type PayActivity } from '../src/server/pay-rules';

const rates = { drugSale: 30, transaction: 20, heist: 10, action: 5 };
const coke = (quantity: number, memberId: string | null = null) => ({
  itemId: 'coke',
  quantity,
  produced: false,
  memberId,
});

describe('member pay', () => {
  it('averages the purchase price of single-item purchases', () => {
    const costs = averageCosts(
      [
        { amount: 500_000, lines: [{ itemId: 'coke', quantity: 1_000 }] },
        { amount: 300_000, lines: [{ itemId: 'coke', quantity: 500 }] },
        // plusieurs objets : le prix de chacun est inconnu, l'achat est ignoré
        {
          amount: 1_000,
          lines: [
            { itemId: 'coke', quantity: 1 },
            { itemId: 'weed', quantity: 1 },
          ],
        },
      ],
      new Map([
        ['coke', 999],
        ['weed', 40],
      ]),
    );
    expect(costs.get('coke')).toBeCloseTo(533.33, 1);
    expect(costs.get('weed')).toBe(40);
  });

  it('pays a share of the drug sale profit', () => {
    const costs = new Map([['coke', 500]]);
    const sale: PayActivity = {
      kind: 'NPC_SALE',
      amount: 70_000,
      ledger: { kind: 'INCOME' },
      participants: [{ memberId: 'tony' }],
      lines: [coke(70, 'tony')],
    };
    // (70 000 − 70 × 500) × 30 % = 10 500
    expect(payByMember([sale], costs, rates).get('tony')).toBe(10_500);
  });

  it('pays heists and actions on the gain, split between participants', () => {
    const heist: PayActivity = {
      kind: 'HEIST',
      amount: 100_000,
      ledger: { kind: 'INCOME' },
      participants: [{ memberId: 'a' }, { memberId: 'b' }],
      lines: [],
    };
    const action: PayActivity = { ...heist, kind: 'ACTION', amount: 2_000 };
    const pay = payByMember([heist, action], new Map(), rates);
    expect(pay.get('a')).toBe(5_050);
    expect(pay.get('b')).toBe(5_050);
  });

  it('pays nothing for a purchase or a sale at a loss', () => {
    const costs = new Map([['coke', 500]]);
    const purchase: PayActivity = {
      kind: 'TRANSACTION',
      amount: 50_000,
      ledger: { kind: 'EXPENSE' },
      participants: [{ memberId: 'a' }],
      lines: [{ ...coke(100), produced: true }],
    };
    const loss: PayActivity = {
      kind: 'TRANSACTION',
      amount: 1_000,
      ledger: { kind: 'INCOME' },
      participants: [{ memberId: 'a' }],
      lines: [coke(10)],
    };
    expect(payByMember([purchase, loss], costs, rates).size).toBe(0);
  });
});
