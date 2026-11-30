'use server';

import { suggestBudgetsFlow } from '@/ai/flows/suggest-budgets';
import { z } from 'zod';
import { getTransactions } from '@/app/actions/transactions';
import { getBudgets } from '@/app/actions/budgets';

const suggestBudgetsInputSchema = z.object({
  userId: z.string().uuid(),
  goals: z.string().optional(),
});

export async function suggestBudgets(userId: string, goals?: string) {
  try {
    const validated = suggestBudgetsInputSchema.parse({ userId, goals });

    // Get user's income and expenses for the current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startDate = startOfMonth.toISOString().split('T')[0];

    const transactions = await getTransactions(validated.userId, startDate);

    // Calculate income and expenses by category
    let income = 0;
    const expenses: Record<string, number> = {};

    for (const tx of transactions) {
      const amount = Number(tx.amount);
      if (tx.type === 'income') {
        income += amount;
      } else {
        expenses[tx.category] = (expenses[tx.category] || 0) + amount;
      }
    }

    // Get current budgets
    const currentBudgets = await getBudgets(validated.userId);

    const result = await suggestBudgetsFlow({
      income,
      expenses,
      currentBudgets: currentBudgets.map(b => ({
        category: b.category,
        amount: Number(b.amount),
        period: b.period,
      })),
      goals: validated.goals,
    });

    return result;
  } catch (error) {
    console.error('Error suggesting budgets:', error);
    return null;
  }
}