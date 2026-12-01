import { auth } from '@/auth';
import { db } from '@/db';
import { users, transactions, appointments, budgets, recurringTransactions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Delete all related data (cascade should handle this, but explicit is safer)
    await db.delete(transactions).where(eq(transactions.userId, session.user.id));
    await db.delete(appointments).where(eq(appointments.userId, session.user.id));
    await db.delete(budgets).where(eq(budgets.userId, session.user.id));
    await db.delete(recurringTransactions).where(eq(recurringTransactions.userId, session.user.id));
    await db.delete(users).where(eq(users.id, session.user.id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Account deletion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}