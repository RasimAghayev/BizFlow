import { ai } from '../ai-instance';
import { z } from 'zod';

const categorizeInput = z.object({
  description: z.string().min(1).max(500),
  amount: z.number().positive(),
});

const categorizeOutput = z.object({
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
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
});

export const categorizeTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeTransaction',
    inputSchema: categorizeInput as any,
    outputSchema: categorizeOutput as any,
  },
  async (input) => {
    const { description, amount } = input;

    const prompt = `Categorize this transaction based on the description and amount.

Description: "${description}"
Amount: $${amount}

Available categories:
INCOME:
- salary: Regular employment income
- freelance: Freelance/contract work income
- investment: Investment returns, dividends, interest
- other_income: Any other income sources

EXPENSE:
- housing: Rent, mortgage, property taxes, HOA fees
- food: Groceries, restaurants, food delivery
- transportation: Gas, public transit, rideshare, car maintenance
- utilities: Electricity, water, gas, internet, phone
- entertainment: Movies, games, streaming, hobbies
- healthcare: Medical, dental, pharmacy, insurance
- shopping: Clothing, electronics, household items
- education: Tuition, courses, books, certifications
- other_expense: Any other expenses

Return ONLY a JSON object with:
- category: one of the categories above
- confidence: 0.0 to 1.0
- reasoning: brief explanation`;

    const { output } = await ai.generate({
      prompt,
      output: { schema: categorizeOutput as any },
      config: { temperature: 0.1 },
    });

    return output!;
  }
);