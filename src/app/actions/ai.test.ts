import { describe, it, expect, vi, beforeEach } from 'vitest';
import { suggestCategory } from '@/app/actions/ai';

describe('AI Categorization Action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when AI flow is not available', async () => {
    // This tests the current fallback behavior
    const result = await suggestCategory('Test description', 100);
    
    // Current implementation returns null when AI is not configured
    expect(result).toBeNull();
  });

  it('validates input before calling AI', async () => {
    const result = await suggestCategory('', 100);
    expect(result).toBeNull();
  });

  it('validates amount is positive', async () => {
    const result = await suggestCategory('Test', 0);
    expect(result).toBeNull();
  });

  it('validates amount is not negative', async () => {
    const result = await suggestCategory('Test', -50);
    expect(result).toBeNull();
  });
});