import { ai } from '../ai-instance';
import { z } from 'zod';

const budgetSuggestionInput = z.object({
  income: z.number().positive(),
  expenses: z.record(z.string(), z.number().nonnegative()),
  currentBudgets: z.array(z.object({
    category: z.string(),
    amount: z.number(),
    period: z.string(),
  })).optional(),
  goals: z.string().optional(),
});

const budgetSuggestionOutput = z.object({
  suggestedBudgets: z.array(z.object({
    category: z.string(),
    suggestedAmount: z.number().positive(),
    reasoning: z.string(),
    confidence: z.number().min(0).max(1),
  })),
  totalSuggested: z.number().positive(),
  savingsPotential: z.number().nonnegative(),
  warnings: z.array(z.string()).optional(),
});

export const suggestBudgetsFlow = ai.defineFlow(
  {
    name: 'suggestBudgets',
    inputSchema: budgetSuggestionInput as any,
    outputSchema: budgetSuggestionOutput as any,
  },
  async (input) => {
    const { income, expenses, currentBudgets = [], goals } = input;

    const totalExpenses = Object.values(expenses as Record<string, number>).reduce((sum: number, val: number) => sum + val, 0);
    const disposableIncome = income - totalExpenses;

    const prompt = `You are a financial advisor helping a user create budgets based on their income and spending patterns.

User Financial Data:
- Monthly Income: $${income.toLocaleString()}
- Current Monthly Expenses: $${totalExpenses.toLocaleString()}
- Disposable Income: $${disposableIncome.toLocaleString()}
- Expense Breakdown: ${JSON.stringify(expenses, null, 2)}
${currentBudgets.length > 0 ? `- Current Budgets: ${JSON.stringify(currentBudgets, null, 2)}` : ''}
${goals ? `- Financial Goals: ${goals}` : ''}

Available Expense Categories:
- housing: Rent, mortgage, property taxes
- food: Groceries, restaurants, food delivery
- transportation: Gas, public transit, car maintenance
- utilities: Electricity, water, gas, internet, phone
- entertainment: Movies, games, streaming, hobbies
- healthcare: Medical, dental, pharmacy, insurance
- shopping: Clothing, electronics, household items
- education: Tuition, courses, books, certifications
- other_expense: Any other expenses

Guidelines:
- Use 50/30/20 rule as baseline (50% needs, 30% wants, 20% savings)
- Housing should typically be 25-35% of income
- Food 10-15%, Transportation 10-15%, Utilities 5-10%
- Entertainment/Shopping 5-10% each
- Healthcare 5-10%, Education 2-5%
- Always leave room for savings (at least 20% of income)
- If user has goals, prioritize categories that align

Return ONLY a JSON object with:
- suggestedBudgets: array of { category, suggestedAmount, reasoning, confidence }
- totalSuggested: sum of all suggested amounts
- savingsPotential: income - totalSuggested
- warnings: optional array of strings`;

    const { output } = await ai.generate({
      prompt,
      output: { schema: budgetSuggestionOutput as any },
      config: { temperature: 0.2 },
    });

    return output!;
  }
);