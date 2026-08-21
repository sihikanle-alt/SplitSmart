import { describe, it, expect } from 'vitest';
import { calculateDebtSimplification } from './debtSimplifier';

describe('Debt Simplification Logic', () => {
  it('should return empty array if less than 2 members', () => {
    const members = [{ user_id: 'user1' }];
    const expenses = [];
    expect(calculateDebtSimplification(members, expenses)).toEqual([]);
  });

  it('should correctly calculate a simple 2-person split', () => {
    const members = [{ user_id: 'user1' }, { user_id: 'user2' }];
    const expenses = [
      { amount: 100, paid_by: 'user1' }
    ];

    const result = calculateDebtSimplification(members, expenses);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      from: 'user2',
      to: 'user1',
      amount: '50.00'
    });
  });

  it('should simplify multi-person balances correctly', () => {
    const members = [{ user_id: 'A' }, { user_id: 'B' }, { user_id: 'C' }];
    const expenses = [
      { amount: 300, paid_by: 'A' } // Each owes 100. A is +200, B is -100, C is -100
    ];

    const result = calculateDebtSimplification(members, expenses);
    expect(result).toHaveLength(2);
    expect(result).toContainEqual({ from: 'B', to: 'A', amount: '100.00' });
    expect(result).toContainEqual({ from: 'C', to: 'A', amount: '100.00' });
  });
});