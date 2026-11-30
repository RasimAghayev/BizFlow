'use server';

import { db } from '@/db';
import { transactions, type NewTransaction, type Transaction } from '@/db/schema';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: z.enum([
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
  ]),
  amount: z.number().positive(),
  description: z.string().optional(),
  date: z.string().date(),
});

export async function getTransactions(userId: string, startDate?: string, endDate?: string): Promise<Transaction[]> {
  try {
    const conditions = [eq(transactions.userId, userId)];
    
    if (startDate) {
      conditions.push(gte(transactions.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(transactions.date, endDate));
    }

    return await db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.date));
  } catch (error) {
    console.error('Error fetching transactions:', error);
    throw new Error('Failed to fetch transactions');
  }
}

export async function getTransactionById(id: string, userId: string): Promise<Transaction | null> {
  try {
    const result = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching transaction:', error);
    throw new Error('Failed to fetch transaction');
  }
}

export async function createTransaction(userId: string, data: NewTransaction): Promise<Transaction> {
  try {
    const validated = transactionSchema.parse(data);
    const result = await db
      .insert(transactions)
      .values({ ...validated, userId })
      .returning();
    
    revalidatePath('/dashboard/revenue');
    revalidatePath('/dashboard/expenses');
    revalidatePath('/dashboard');
    
    return result[0];
  } catch (error) {
    console.error('Error creating transaction:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to create transaction');
  }
}

export async function updateTransaction(
  id: string,
  userId: string,
  data: Partial<NewTransaction>
): Promise<Transaction | null> {
  try {
    const validated = transactionSchema.partial().parse(data);
    const result = await db
      .update(transactions)
      .set({ ...validated, updatedAt: new Date() })
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .returning();
    
    revalidatePath('/dashboard/revenue');
    revalidatePath('/dashboard/expenses');
    revalidatePath('/dashboard');
    
    return result[0] || null;
  } catch (error) {
    console.error('Error updating transaction:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to update transaction');
  }
}

export async function deleteTransaction(id: string, userId: string): Promise<boolean> {
  try {
    const result = await db
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .returning({ id: transactions.id });
    
    revalidatePath('/dashboard/revenue');
    revalidatePath('/dashboard/expenses');
    revalidatePath('/dashboard');
    
    return result.length > 0;
  } catch (error) {
    console.error('Error deleting transaction:', error);
    throw new Error('Failed to delete transaction');
  }
}

export async function getTransactionStats(userId: string, startDate?: string, endDate?: string): Promise<{
  totalIncome: number;
  totalExpense: number;
  balance: number;
}> {
  try {
    const conditions = [eq(transactions.userId, userId)];
    
    if (startDate) {
      conditions.push(gte(transactions.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(transactions.date, endDate));
    }

    const incomeResult = await db
      .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
      .from(transactions)
      .where(and(...conditions, eq(transactions.type, 'income')));

    const expenseResult = await db
      .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
      .from(transactions)
      .where(and(...conditions, eq(transactions.type, 'expense')));

    const totalIncome = Number(incomeResult[0]?.total || 0);
    const totalExpense = Number(expenseResult[0]?.total || 0);

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    };
  } catch (error) {
    console.error('Error fetching transaction stats:', error);
    throw new Error('Failed to fetch transaction stats');
  }
}

export async function getMonthlyRevenueData(userId: string, months: number = 12): Promise<{ month: string; revenue: number; expenses: number }[]> {
  try {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split('T')[0];

    const conditions = [
      eq(transactions.userId, userId),
      gte(transactions.date, startDateStr),
    ];

    const incomeData = await db
      .select({
        month: sql<string>`TO_CHAR(${transactions.date}, 'YYYY-MM')`,
        revenue: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(and(...conditions, eq(transactions.type, 'income')))
      .groupBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`);

    const expenseData = await db
      .select({
        month: sql<string>`TO_CHAR(${transactions.date}, 'YYYY-MM')`,
        expenses: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(and(...conditions, eq(transactions.type, 'expense')))
      .groupBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`);

    const expenseMap = new Map(expenseData.map(d => [d.month, Number(d.expenses)]));
    
    return incomeData.map(d => ({
      month: d.month,
      revenue: Number(d.revenue),
      expenses: expenseMap.get(d.month) || 0,
    }));
  } catch (error) {
    console.error('Error fetching monthly revenue data:', error);
    throw new Error('Failed to fetch monthly revenue data');
  }
}