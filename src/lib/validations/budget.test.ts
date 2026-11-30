import { describe, it, expect } from 'vitest';
import {
  budgetSchema,
  createBudgetSchema,
  updateBudgetSchema,
  budgetFilterSchema,
  budgetPeriodSchema,
} from '@/lib/validations/budget';

describe('Budget Validation Schemas', () => {
  describe('budgetSchema', () => {
    it('validates a valid budget', () => {
      const valid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        alertThreshold: '80',
      };

      const result = budgetSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('validates with default alertThreshold', () => {
      const valid = {
        category: 'housing',
        amount: '1000',
        period: 'monthly',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(valid);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.alertThreshold).toBe('80');
      }
    });

    it('rejects empty category', () => {
      const invalid = {
        category: '',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toBe('Category is required');
      }
    });

    it('rejects negative amount', () => {
      const invalid = {
        category: 'food',
        amount: '-100',
        period: 'monthly',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects zero amount', () => {
      const invalid = {
        category: 'food',
        amount: '0',
        period: 'monthly',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects non-numeric amount', () => {
      const invalid = {
        category: 'food',
        amount: 'abc',
        period: 'monthly',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects empty startDate', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects invalid period', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'invalid',
        startDate: '2026-01-01',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects alertThreshold over 100', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        alertThreshold: '150',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects alertThreshold under 1', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        alertThreshold: '0',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it('rejects non-numeric alertThreshold', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        alertThreshold: 'abc',
      };

      const result = budgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('createBudgetSchema', () => {
    it('requires userId', () => {
      const valid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        userId: '00000000-0000-0000-0000-000000000001',
      };

      const result = createBudgetSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects invalid userId', () => {
      const invalid = {
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        userId: 'invalid-uuid',
      };

      const result = createBudgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('updateBudgetSchema', () => {
    it('allows partial updates', () => {
      const valid = {
        amount: '600',
        userId: '00000000-0000-0000-0000-000000000001',
      };

      const result = updateBudgetSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('requires userId', () => {
      const invalid = {
        amount: '600',
      };

      const result = updateBudgetSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('budgetFilterSchema', () => {
    it('validates with defaults', () => {
      const valid = {};

      const result = budgetFilterSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('accepts valid filters', () => {
      const valid = {
        category: 'food',
        period: 'monthly',
        isActive: true,
      };

      const result = budgetFilterSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });
  });

  describe('budgetPeriodSchema', () => {
    it('accepts valid periods', () => {
      const periods = ['weekly', 'monthly', 'quarterly', 'yearly'];
      periods.forEach((period) => {
        const result = budgetPeriodSchema.safeParse(period);
        expect(result.success).toBe(true);
      });
    });

    it('rejects invalid period', () => {
      const result = budgetPeriodSchema.safeParse('invalid');
      expect(result.success).toBe(false);
    });
  });
});