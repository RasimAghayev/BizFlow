'use server';

import { categorizeTransactionFlow } from '@/ai/flows/categorize-transaction';
import { z } from 'zod';

const categorizeInputSchema = z.object({
  description: z.string().min(1).max(500),
  amount: z.number().positive(),
});

export async function suggestCategory(description: string, amount: number): Promise<{
  category: string;
  confidence: number;
  reasoning: string;
} | null> {
  try {
    const validated = categorizeInputSchema.parse({ description, amount });
    const result = await categorizeTransactionFlow(validated);
    return result;
  } catch (error) {
    console.error('Error suggesting category:', error);
    return null;
  }
}