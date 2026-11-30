import { describe, it, expect } from 'vitest';
import {
  transactionSchema,
  createTransactionSchema,
  updateTransactionSchema,
  transactionFilterSchema,
  transactionCategorySchema,
} from '@/lib/validations/transaction';

describe('Transaction Validation Schemas', () => {
  describe('transactionSchema', () => {
    it('validates a valid income transaction', () => {
      const validIncome = {
        date: '2026-01-15',
        amount: '1000.00',
        description: 'Salary payment',
        category: 'salary',
        type: 'income' as const,
      };

      const result = transactionSchema.safeParse(validIncome);
      expect(result.success).toBe(true);
    });

    it('validates a valid expense transaction', () => {
      const validExpense = {
        date: '2026-01-15',
        amount: '50.00',
        description: 'Groceries',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(validExpense);
      expect(result.success).toBe(true);
    });

    it('rejects empty date', () => {
      const invalid = {
        date: '',
        amount: '100',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Date is required');
      }
    });

    it('rejects negative amount', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '-50',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Amount must be positive');
      }
    });

    it('rejects zero amount', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '0',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects non-numeric amount', () => {
      const invalid = {
        date: '2026-01-15',
        amount: 'abc',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects empty description', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '100',
        description: '',
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Description is required');
      }
    });

    it('rejects description too long', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '100',
        description: 'a'.repeat(501),
        category: 'food',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Description too long');
      }
    });

    it('rejects empty category', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '100',
        description: 'Test',
        category: '',
        type: 'expense' as const,
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Category is required');
      }
    });

    it('rejects invalid type', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '100',
        description: 'Test',
        category: 'food',
        type: 'invalid',
      };

      const result = transactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('createTransactionSchema', () => {
    it('requires userId', () => {
      const valid = {
        date: '2026-01-15',
        amount: '100',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
        userId: '00000000-0000-0000-0000-000000000001',
      };

      const result = createTransactionSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects invalid userId', () => {
      const invalid = {
        date: '2026-01-15',
        amount: '100',
        description: 'Test',
        category: 'food',
        type: 'expense' as const,
        userId: 'invalid-uuid',
      };

      const result = createTransactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('updateTransactionSchema', () => {
    it('allows partial updates', () => {
      const valid = {
        amount: '200',
        userId: '00000000-0000-0000-0000-000000000001',
      };

      const result = updateTransactionSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('requires userId', () => {
      const invalid = {
        amount: '200',
      };

      const result = updateTransactionSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('transactionFilterSchema', () => {
    it('validates with defaults', () => {
      const valid = {};

      const result = transactionFilterSchema.safeParse(valid);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(50);
        expect(result.data.offset).toBe(0);
      }
    });

    it('accepts valid filters', () => {
      const valid = {
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        type: 'income' as const,
        category: 'salary',
        limit: 20,
        offset: 10,
      };

      const result = transactionFilterSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects limit over 100', () => {
      const invalid = { limit: 101 };

      const result = transactionFilterSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects negative offset', () => {
      const invalid = { offset: -1 };

      const result = transactionFilterSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('transactionCategorySchema', () => {
    it('accepts valid income categories', () => {
      const incomeCategories = ['salary', 'freelance', 'investment', 'other_income'];
      incomeCategories.forEach((cat) => {
        const result = transactionCategorySchema.safeParse(cat);
        expect(result.success).toBe(true);
      });
    });

    it('accepts valid expense categories', () => {
      const expenseCategories = [
        'housing', 'food', 'transportation', 'utilities',
        'entertainment', 'healthcare', 'shopping', 'education', 'other_expense'
      ];
      expenseCategories.forEach((cat) => {
        const result = transactionCategorySchema.safeParse(cat);
        expect(result.success).toBe(true);
      });
    });

    it('rejects invalid category', () => {
      const result = transactionCategorySchema.safeParse('invalid_category');
      expect(result.success).toBe(false);
    });
  });
});