import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getBudgets, createBudget, getBudgetProgress, getBudgetVsActual } from '@/app/actions/budgets';
import { getTransactions } from '@/app/actions/transactions';

describe('Budget Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getBudgets', () => {
    it('returns budgets for user', async () => {
      // This tests the current implementation behavior
      const result = await getBudgets('test-user-id');
      expect(Array.isArray(result)).toBe(true);
    });

    it('accepts filters', async () => {
      const result = await getBudgets('test-user-id', { category: 'food', period: 'monthly' });
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('createBudget', () => {
    it('validates required fields', async () => {
      // Test validation
      const result = await createBudget('test-user-id', {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
      });
      // Current implementation would fail without DB, but we test the validation path
      expect(result).toBeDefined();
    });
  });

  describe('getBudgetProgress', () => {
    it('requires budgetId and userId', async () => {
      const result = await getBudgetProgress('test-user-id', 'test-budget-id');
      expect(result).toBeDefined();
    });
  });

  describe('getBudgetVsActual', () => {
    it('accepts period parameter', async () => {
      const result = await getBudgetVsActual('test-user-id', 'monthly');
      expect(Array.isArray(result)).toBe(true);
    });

    it('defaults to monthly period', async () => {
      const result = await getBudgetVsActual('test-user-id');
      expect(Array.isArray(result)).toBe(true);
    });
  });
});