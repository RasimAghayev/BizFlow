'use server';

import { db } from '@/db';
import { budgets, transactions } from '@/db/schema';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  createBudgetSchema,
  updateBudgetSchema,
  budgetFilterSchema,
  type CreateBudgetInput,
  type UpdateBudgetInput,
  type BudgetFilter,
} from '@/lib/validations/budget';
export type { Budget } from '@/db/schema';

export async function getBudgets(userId: string, filters?: BudgetFilter) {
  try {
    const validated = budgetFilterSchema.parse(filters || {});
    const conditions: any[] = [eq(budgets.userId, userId)];

    if (validated.category) {
      conditions.push(eq(budgets.category, validated.category as any));
    }
    if (validated.period) {
      conditions.push(eq(budgets.period, validated.period));
    }
    if (validated.isActive !== undefined) {
      const now = new Date().toISOString().split('T')[0];
      if (validated.isActive) {
        conditions.push(
          and(
            lte(budgets.startDate, now),
            sql`(${budgets.endDate} IS NULL OR ${budgets.endDate} >= ${now})`
          )
        );
      } else {
        conditions.push(
          sql`(${budgets.endDate} IS NOT NULL AND ${budgets.endDate} < ${now})`
        );
      }
    }

    return await db
      .select()
      .from(budgets)
      .where(and(...conditions))
      .orderBy(desc(budgets.createdAt));
  } catch (error) {
    console.error('Error fetching budgets:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.issues.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to fetch budgets');
  }
}

export async function getBudgetById(id: string, userId: string) {
  try {
    const result = await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.id, id), eq(budgets.userId, userId)))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching budget:', error);
    throw new Error('Failed to fetch budget');
  }
}

export async function createBudget(userId: string, data: CreateBudgetInput) {
  try {
    const validated = createBudgetSchema.parse(data);

    // Check if budget for this category and period already exists and is active
    const existing = await db
      .select()
      .from(budgets)
      .where(
        and(
          eq(budgets.userId, userId),
          eq(budgets.category, validated.category),
          eq(budgets.period, validated.period),
          lte(budgets.startDate, validated.startDate),
          sql`(${budgets.endDate} IS NULL OR ${budgets.endDate} >= ${validated.startDate})`
        )
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error(`Budget for ${validated.category} (${validated.period}) already exists for this period`);
    }

    const result = await db
      .insert(budgets)
      .values({ ...validated, userId })
      .returning();

    revalidatePath('/dashboard/budgets');
    revalidatePath('/dashboard');

    return result[0];
  } catch (error) {
    console.error('Error creating budget:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.issues.map(e => e.message).join(', ')}`);
    }
    throw error;
  }
}

export async function updateBudget(id: string, userId: string, data: UpdateBudgetInput) {
  try {
    const validated = updateBudgetSchema.parse(data);

    const result = await db
      .update(budgets)
      .set({ ...validated, updatedAt: new Date() })
      .where(and(eq(budgets.id, id), eq(budgets.userId, userId)))
      .returning();

    revalidatePath('/dashboard/budgets');
    revalidatePath('/dashboard');

    return result[0] || null;
  } catch (error) {
    console.error('Error updating budget:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.issues.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to update budget');
  }
}

export async function deleteBudget(id: string, userId: string) {
  try {
    const result = await db
      .delete(budgets)
      .where(and(eq(budgets.id, id), eq(budgets.userId, userId)))
      .returning({ id: budgets.id });

    revalidatePath('/dashboard/budgets');
    revalidatePath('/dashboard');

    return result.length > 0;
  } catch (error) {
    console.error('Error deleting budget:', error);
    throw new Error('Failed to delete budget');
  }
}

export async function getBudgetProgress(userId: string, budgetId: string) {
  try {
    const budget = await getBudgetById(budgetId, userId);
    if (!budget) {
      throw new Error('Budget not found');
    }

    // Calculate spending for this budget's period and category
    const periodStart = budget.startDate;
    const periodEnd = budget.endDate || new Date().toISOString().split('T')[0];

    const spendingResult = await db
      .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.category, budget.category),
          eq(transactions.type, 'expense'),
          gte(transactions.date, periodStart),
          lte(transactions.date, periodEnd)
        )
      );

    const spent = Number(spendingResult[0]?.total || 0);
    const budgetAmount = Number(budget.amount);
    const percentage = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;
    const remaining = budgetAmount - spent;
    const isOverBudget = spent > budgetAmount;
    const isAlert = percentage >= Number(budget.alertThreshold);

    return {
      budget,
      spent,
      budgetAmount,
      remaining,
      percentage: Math.round(percentage * 100) / 100,
      isOverBudget,
      isAlert,
      alertThreshold: Number(budget.alertThreshold),
    };
  } catch (error) {
    console.error('Error fetching budget progress:', error);
    throw new Error('Failed to fetch budget progress');
  }
}

export async function getAllBudgetProgress(userId: string) {
  try {
    const userBudgets = await getBudgets(userId, { isActive: true });
    const progress = await Promise.all(
      userBudgets.map(b => getBudgetProgress(userId, b.id))
    );
    return progress;
  } catch (error) {
    console.error('Error fetching all budget progress:', error);
    throw new Error('Failed to fetch budget progress');
  }
}

export async function getBudgetVsActual(userId: string, period: 'weekly' | 'monthly' | 'quarterly' | 'yearly' = 'monthly') {
  try {
    const now = new Date();
    let startDate: string;

    switch (period) {
      case 'weekly':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).toISOString().split('T')[0];
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        break;
      case 'quarterly':
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).toISOString().split('T')[0];
        break;
      case 'yearly':
        startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        break;
    }

    // Get all budgets for this period
    const userBudgets = await getBudgets(userId, { period });

    // Get actual spending by category
    const spendingByCategory = await db
      .select({
        category: transactions.category,
        total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, 'expense'),
          gte(transactions.date, startDate)
        )
      )
      .groupBy(transactions.category);

    const spendingMap = new Map(spendingByCategory.map(s => [s.category, Number(s.total)]));

    return userBudgets.map(budget => {
      const spent = spendingMap.get(budget.category) || 0;
      const budgetAmount = Number(budget.amount);
      const percentage = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;

      return {
        category: budget.category,
        budgeted: budgetAmount,
        spent,
        remaining: budgetAmount - spent,
        percentage: Math.round(percentage * 100) / 100,
        isOverBudget: spent > budgetAmount,
        alertThreshold: Number(budget.alertThreshold),
        isAlert: percentage >= Number(budget.alertThreshold),
      };
    });
  } catch (error) {
    console.error('Error fetching budget vs actual:', error);
    throw new Error('Failed to fetch budget vs actual');
  }
}