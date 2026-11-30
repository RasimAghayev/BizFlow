import { z } from 'zod';
import { transactionCategorySchema, transactionTypeEnum } from './transaction';

export const recurringFrequencySchema = z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'yearly']);

export const recurringTransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: transactionCategorySchema,
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  description: z.string().max(500, 'Description too long').optional(),
  frequency: recurringFrequencySchema,
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const createRecurringTransactionSchema = recurringTransactionSchema.extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const updateRecurringTransactionSchema = recurringTransactionSchema.partial().extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const recurringTransactionFilterSchema = z.object({
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().optional(),
  frequency: recurringFrequencySchema.optional(),
  isActive: z.boolean().optional(),
});

export type RecurringTransactionInput = z.infer<typeof recurringTransactionSchema>;
export type CreateRecurringTransactionInput = z.infer<typeof createRecurringTransactionSchema>;
export type UpdateRecurringTransactionInput = z.infer<typeof updateRecurringTransactionSchema>;
export type RecurringTransactionFilter = z.infer<typeof recurringTransactionFilterSchema>;
export type RecurringFrequency = z.infer<typeof recurringFrequencySchema>;