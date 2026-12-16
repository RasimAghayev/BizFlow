'use server';

import { db } from '@/db';
import { recurringTransactions, transactions, type RecurringTransaction } from '@/db/schema';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  createRecurringTransactionSchema,
  updateRecurringTransactionSchema,
  recurringTransactionFilterSchema,
  type CreateRecurringTransactionInput,
  type UpdateRecurringTransactionInput,
  type RecurringTransactionFilter,
} from '@/lib/validations/recurring-transaction';

export type { RecurringTransaction } from '@/db/schema';

function calculateNextOccurrence(startDate: string, frequency: string): string {
  const date = new Date(startDate);
  switch (frequency) {
    case 'daily':
      date.setDate(date.getDate() + 1);
      break;
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }
  return date.toISOString().split('T')[0];
}

export async function getRecurringTransactions(userId: string, filters?: RecurringTransactionFilter) {
  try {
    const validated = recurringTransactionFilterSchema.parse(filters || {});
    const conditions = [eq(recurringTransactions.userId, userId)];

    if (validated.type) {
      conditions.push(eq(recurringTransactions.type, validated.type));
    }
    if (validated.category) {
      conditions.push(eq(recurringTransactions.category, validated.category as any));
    }
    if (validated.frequency) {
      conditions.push(eq(recurringTransactions.frequency, validated.frequency));
    }
    if (validated.isActive !== undefined) {
      conditions.push(eq(recurringTransactions.isActive, validated.isActive));
    }

    return await db
      .select()
      .from(recurringTransactions)
      .where(and(...conditions))
      .orderBy(desc(recurringTransactions.createdAt));
  } catch (error) {
    console.error('Error fetching recurring transactions:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to fetch recurring transactions');
  }
}

export async function getRecurringTransactionById(id: string, userId: string) {
  try {
    const result = await db
      .select()
      .from(recurringTransactions)
      .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching recurring transaction:', error);
    throw new Error('Failed to fetch recurring transaction');
  }
}

export async function createRecurringTransaction(userId: string, data: CreateRecurringTransactionInput) {
  try {
    const validated = createRecurringTransactionSchema.parse(data);

    const nextOccurrence = calculateNextOccurrence(validated.startDate, validated.frequency);

    const result = await db
      .insert(recurringTransactions)
      .values({ ...validated, userId, nextOccurrence })
      .returning();

    revalidatePath('/dashboard/recurring');
    revalidatePath('/dashboard');

    return result[0];
  } catch (error) {
    console.error('Error creating recurring transaction:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw error;
  }
}

export async function updateRecurringTransaction(id: string, userId: string, data: UpdateRecurringTransactionInput) {
  try {
    const validated = updateRecurringTransactionSchema.parse(data);

    // Recalculate next occurrence if start date or frequency changed
    let nextOccurrence: string | undefined;
    if (validated.startDate || validated.frequency) {
      const current = await getRecurringTransactionById(id, userId);
      if (current) {
        const startDate = validated.startDate || current.startDate.toISOString().split('T')[0];
        const frequency = validated.frequency || current.frequency;
        nextOccurrence = calculateNextOccurrence(startDate, frequency);
      }
    }

    const updateData = { ...validated, updatedAt: new Date() };
    if (nextOccurrence) {
      updateData.nextOccurrence = nextOccurrence;
    }

    const result = await db
      .update(recurringTransactions)
      .set(updateData)
      .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
      .returning();

    revalidatePath('/dashboard/recurring');
    revalidatePath('/dashboard');

    return result[0] || null;
  } catch (error) {
    console.error('Error updating recurring transaction:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to update recurring transaction');
  }
}

export async function deleteRecurringTransaction(id: string, userId: string) {
  try {
    const result = await db
      .delete(recurringTransactions)
      .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
      .returning({ id: recurringTransactions.id });

    revalidatePath('/dashboard/recurring');
    revalidatePath('/dashboard');

    return result.length > 0;
  } catch (error) {
    console.error('Error deleting recurring transaction:', error);
    throw new Error('Failed to delete recurring transaction');
  }
}

export async function toggleRecurringTransaction(id: string, userId: string) {
  try {
    const current = await getRecurringTransactionById(id, userId);
    if (!current) throw new Error('Recurring transaction not found');

    const result = await db
      .update(recurringTransactions)
      .set({ isActive: !current.isActive, updatedAt: new Date() })
      .where(and(eq(recurringTransactions.id, id), eq(recurringTransactions.userId, userId)))
      .returning();

    revalidatePath('/dashboard/recurring');
    revalidatePath('/dashboard');

    return result[0];
  } catch (error) {
    console.error('Error toggling recurring transaction:', error);
    throw new Error('Failed to toggle recurring transaction');
  }
}

export async function getDueRecurringTransactions(userId: string) {
  try {
    const today = new Date().toISOString().split('T')[0];

    return await db
      .select()
      .from(recurringTransactions)
      .where(
        and(
          eq(recurringTransactions.userId, userId),
          eq(recurringTransactions.isActive, true),
          lte(recurringTransactions.nextOccurrence, today)
        )
      )
      .orderBy(recurringTransactions.nextOccurrence);
  } catch (error) {
    console.error('Error fetching due recurring transactions:', error);
    throw new Error('Failed to fetch due recurring transactions');
  }
}

export async function processDueRecurringTransactions(userId: string) {
  try {
    const due = await getDueRecurringTransactions(userId);
    const results = [];

    for (const recurring of due) {
      // Create the actual transaction
      const transactionResult = await db
        .insert(transactions)
        .values({
          userId,
          type: recurring.type,
          category: recurring.category,
          amount: recurring.amount,
          description: recurring.description || `Recurring: ${recurring.category}`,
          date: recurring.nextOccurrence,
        })
        .returning();

      // Update next occurrence
      const nextOccurrence = calculateNextOccurrence(
        recurring.nextOccurrence,
        recurring.frequency
      );

      // Check if we should deactivate (past end date)
      const shouldDeactivate = recurring.endDate && nextOccurrence > recurring.endDate;

      await db
        .update(recurringTransactions)
        .set({
          nextOccurrence: shouldDeactivate ? null : nextOccurrence,
          isActive: !shouldDeactivate,
          updatedAt: new Date(),
        })
        .where(eq(recurringTransactions.id, recurring.id));

      results.push({
        recurringId: recurring.id,
        transactionId: transactionResult[0].id,
        nextOccurrence: shouldDeactivate ? null : nextOccurrence,
      });
    }

    revalidatePath('/dashboard/recurring');
    revalidatePath('/dashboard/transactions');
    revalidatePath('/dashboard');

    return results;
  } catch (error) {
    console.error('Error processing recurring transactions:', error);
    throw new Error('Failed to process recurring transactions');
  }
}

export async function getUpcomingRecurringTransactions(userId: string, days: number = 30) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const future = new Date();
    future.setDate(future.getDate() + days);
    const futureDate = future.toISOString().split('T')[0];

    return await db
      .select()
      .from(recurringTransactions)
      .where(
        and(
          eq(recurringTransactions.userId, userId),
          eq(recurringTransactions.isActive, true),
          gte(recurringTransactions.nextOccurrence, today),
          lte(recurringTransactions.nextOccurrence, futureDate)
        )
      )
      .orderBy(recurringTransactions.nextOccurrence);
  } catch (error) {
    console.error('Error fetching upcoming recurring transactions:', error);
    throw new Error('Failed to fetch upcoming recurring transactions');
  }
}