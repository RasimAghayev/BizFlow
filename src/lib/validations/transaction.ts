import { z } from 'zod';

export const transactionSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  category: z.string().min(1, 'Category is required'),
  type: z.enum(['income', 'expense']),
});

export const transactionCategorySchema = z.enum([
  'salary',
  'freelance',
  'investment',
  'other_income',
  'housing',
  'food',
  'transportation',
  'utilities',
  'entertainment',
  'healthcare',
  'shopping',
  'education',
  'other_expense',
]);

export const createTransactionSchema = transactionSchema.extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const updateTransactionSchema = transactionSchema.partial().extend({
  userId: z.string().uuid('Invalid user ID'),
});

export const transactionFilterSchema = z.object({
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  type: z.enum(['income', 'expense']).optional(),
  category: z.string().optional(),
  limit: z.number().int().positive().max(100).default(50),
  offset: z.number().int().nonnegative().default(0),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilter = z.infer<typeof transactionFilterSchema>;
export type TransactionCategory = z.infer<typeof transactionCategorySchema>;