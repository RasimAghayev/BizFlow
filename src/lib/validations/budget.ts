import { z } from 'zod';
import { transactionCategorySchema } from './transaction';

export const budgetPeriodSchema = z.enum(['weekly', 'monthly', 'quarterly', 'yearly']);

export const budgetSchema = z.object({
  category: transactionCategorySchema,
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  period: budgetPeriodSchema.default('monthly'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  alertThreshold: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0 && parseFloat(val) <= 100, 'Alert threshold must be between 1 and 100').default('80'),
});

export const createBudgetSchema = budgetSchema.extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const updateBudgetSchema = budgetSchema.partial().extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const budgetFilterSchema = z.object({
  category: z.string().optional(),
  period: budgetPeriodSchema.optional(),
  isActive: z.boolean().optional(),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type BudgetFilter = z.infer<typeof budgetFilterSchema>;
export type BudgetPeriod = z.infer<typeof budgetPeriodSchema>;