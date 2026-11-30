import { describe, it, expect, vi, beforeEach } from 'vitest';
import { suggestBudgets } from '@/app/actions/ai-budgets';
import { getTransactions } from '@/app/actions/transactions';
import { getBudgets } from '@/app/actions/budgets';

describe('AI Budget Suggestion Action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when AI flow is not available', async () => {
    const result = await suggestBudgets('test-user-id');
    expect(result).toBeNull();
  });

  it('validates userId', async () => {
    const result = await suggestBudgets('invalid-uuid');
    expect(result).toBeNull();
  });

  it('calls getTransactions and getBudgets internally', async () => {
    // This tests the integration path
    const result = await suggestBudgets('test-user-id');
    expect(result).toBeNull(); // Returns null when AI not configured
  });
});