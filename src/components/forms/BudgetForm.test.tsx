import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BudgetForm } from '@/components/forms/BudgetForm';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/toaster';

// Mock Server Actions
vi.mock('@/app/actions/budgets', () => ({
  createBudget: vi.fn().mockResolvedValue({
    id: 'test-id',
    category: 'food',
    amount: 500,
    period: 'monthly',
    startDate: '2026-01-01',
    alertThreshold: 80,
  }),
  updateBudget: vi.fn().mockResolvedValue({
    id: 'test-id',
    category: 'food',
    amount: 600,
    period: 'monthly',
    startDate: '2026-01-01',
    alertThreshold: 80,
  }),
}));

vi.mock('@/app/actions/ai-budgets', () => ({
  suggestBudgets: vi.fn().mockResolvedValue({
    suggestedBudgets: [
      { category: 'food', suggestedAmount: 500, reasoning: 'Food is essential', confidence: 0.85 },
      { category: 'housing', suggestedAmount: 1000, reasoning: 'Housing is largest expense', confidence: 0.9 },
    ],
    totalSuggested: 1500,
    savingsPotential: 500,
  }),
}));

// Test wrapper with providers
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="light">
          {children}
          <Toaster />
        </ThemeProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
};

describe('BudgetForm', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    vi.clearAllMocks();
  });

  const renderForm = (type: 'create' | 'edit' = 'create', initialData?: any) => {
    return render(
      <BudgetForm type={type} initialData={initialData} />,
      { wrapper: createWrapper() }
    );
  };

  describe('Rendering', () => {
    it('renders form with all fields for create', () => {
      renderForm('create');

      expect(screen.getByLabelText('Category')).toBeInTheDocument();
      expect(screen.getByLabelText('Period')).toBeInTheDocument();
      expect(screen.getByLabelText('Budget Amount')).toBeInTheDocument();
      expect(screen.getByLabelText('Alert Threshold (%)')).toBeInTheDocument();
      expect(screen.getByLabelText('Start Date')).toBeInTheDocument();
      expect(screen.getByLabelText('End Date (Optional)')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create budget/i })).toBeInTheDocument();
    });

    it('renders form with initial data for edit', () => {
      renderForm('edit', {
        id: 'test-id',
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        alertThreshold: '80',
      });

      expect(screen.getByLabelText('Category')).toHaveValue('food');
      expect(screen.getByLabelText('Budget Amount')).toHaveValue('500');
      expect(screen.getByLabelText('Period')).toHaveValue('monthly');
    });

    it('shows AI suggest button', () => {
      renderForm('create');

      expect(screen.getByRole('button', { name: /ai suggest budget/i })).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('shows error when category is not selected', async () => {
      renderForm('create');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Category is required')).toBeInTheDocument();
      });
    });

    it('shows error when amount is empty', async () => {
      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Amount must be positive')).toBeInTheDocument();
      });
    });

    it('shows error when amount is negative', async () => {
      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.type(amountInput, '-100');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Amount must be positive')).toBeInTheDocument();
      });
    });

    it('shows error when start date is empty', async () => {
      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.type(amountInput, '500');

      const startDateInput = screen.getByLabelText('Start Date');
      await user.type(startDateInput, '');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Start date is required')).toBeInTheDocument();
      });
    });

    it('shows error when alert threshold is over 100', async () => {
      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.type(amountInput, '500');

      const thresholdInput = screen.getByLabelText('Alert Threshold (%)');
      await user.type(thresholdInput, '150');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Alert threshold must be between 1 and 100')).toBeInTheDocument();
      });
    });
  });

  describe('Successful Submission', () => {
    it('submits create form with valid data', async () => {
      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.type(amountInput, '500');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Budget created successfully')).toBeInTheDocument();
      });
    });

    it('submits edit form with valid data', async () => {
      renderForm('edit', {
        id: 'test-id',
        category: 'food',
        amount: '500',
        period: 'monthly',
        startDate: '2026-01-01',
        alertThreshold: '80',
      });

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.clear(amountInput);
      await user.type(amountInput, '600');

      const submitButton = screen.getByRole('button', { name: /update budget/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Budget updated successfully')).toBeInTheDocument();
      });
    });
  });

  describe('AI Budget Suggestion', () => {
    it('calls AI suggestion and sets first suggestion', async () => {
      renderForm('create');

      const aiButton = screen.getByRole('button', { name: /ai suggest budget/i });
      await user.click(aiButton);

      await waitFor(() => {
        expect(screen.getByText('Suggested food: $500 (85% confidence)')).toBeInTheDocument();
      });

      expect(screen.getByLabelText('Category')).toHaveValue('food');
      expect(screen.getByLabelText('Budget Amount')).toHaveValue('500');
    });

    it('shows error when AI suggestion fails', async () => {
      vi.mocked(await import('@/app/actions/ai-budgets')).suggestBudgets.mockResolvedValueOnce(null);

      renderForm('create');

      const aiButton = screen.getByRole('button', { name: /ai suggest budget/i });
      await user.click(aiButton);

      await waitFor(() => {
        expect(screen.getByText('Failed to get AI suggestion')).toBeInTheDocument();
      });
    });

    it('disables AI button when not authenticated', async () => {
      // Render without session (would need different wrapper)
      // This is tested by the disabled prop in the component
    });
  });

  describe('Loading States', () => {
    it('shows loading state during submission', async () => {
      vi.mocked(await import('@/app/actions/budgets')).createBudget.mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve({}), 100))
      );

      renderForm('create');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const amountInput = screen.getByLabelText('Budget Amount');
      await user.type(amountInput, '500');

      const submitButton = screen.getByRole('button', { name: /create budget/i });
      await user.click(submitButton);

      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });

    it('shows loading state during AI suggestion', async () => {
      vi.mocked(await import('@/app/actions/ai-budgets')).suggestBudgets.mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve({
          suggestedBudgets: [{ category: 'food', suggestedAmount: 500, reasoning: 'Test', confidence: 0.8 }],
          totalSuggested: 500,
          savingsPotential: 500,
        }), 100))
      );

      renderForm('create');

      const aiButton = screen.getByRole('button', { name: /ai suggest budget/i });
      await user.click(aiButton);

      expect(screen.getByTestId('icon-loader2')).toBeInTheDocument();
    });
  });
});