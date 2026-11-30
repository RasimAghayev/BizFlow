import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/toaster';

// Mock Server Actions
vi.mock('@/app/actions/transactions', () => ({
  createTransaction: vi.fn().mockResolvedValue({
    id: 'test-id',
    date: '2026-01-15',
    amount: 100,
    description: 'Test',
    category: 'food',
    type: 'expense',
  }),
}));

vi.mock('@/app/actions/ai', () => ({
  suggestCategory: vi.fn().mockResolvedValue({
    category: 'food',
    confidence: 0.85,
    reasoning: 'Matched food keyword',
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

describe('TransactionForm', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = userEvent.setup();
    vi.clearAllMocks();
  });

  const renderForm = (type: 'revenue' | 'expense' = 'expense') => {
    return render(<TransactionForm type={type} />, {
      wrapper: createWrapper(),
    });
  };

  describe('Rendering', () => {
    it('renders form with all fields', () => {
      renderForm('expense');

      expect(screen.getByLabelText('Date')).toBeInTheDocument();
      expect(screen.getByLabelText('Amount')).toBeInTheDocument();
      expect(screen.getByLabelText('Description')).toBeInTheDocument();
      expect(screen.getByLabelText('Category')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /log expense/i })).toBeInTheDocument();
    });

    it('renders revenue categories', () => {
      renderForm('revenue');

      const select = screen.getByLabelText('Category');
      fireEvent.click(select);

      expect(screen.getByRole('option', { name: 'Salary' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Freelance' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Investment' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Other Income' })).toBeInTheDocument();
    });

    it('renders expense categories', () => {
      renderForm('expense');

      const select = screen.getByLabelText('Category');
      fireEvent.click(select);

      expect(screen.getByRole('option', { name: 'Housing' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Food' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Transportation' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Utilities' })).toBeInTheDocument();
    });

    it('shows AI suggest button with Sparkles icon', () => {
      renderForm();

      const aiButton = screen.getByLabelText('Get AI category suggestion');
      expect(aiButton).toBeInTheDocument();
      expect(aiButton).toBeDisabled(); // Disabled initially (no description/amount)
    });
  });

  describe('Validation', () => {
    it('shows error when date is empty', async () => {
      renderForm();

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Date is required')).toBeInTheDocument();
      });
    });

    it('shows error when amount is empty', async () => {
      renderForm();

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Amount must be positive')).toBeInTheDocument();
      });
    });

    it('shows error when amount is negative', async () => {
      renderForm();

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '-50');

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Amount must be positive')).toBeInTheDocument();
      });
    });

    it('shows error when description is empty', async () => {
      renderForm();

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Description is required')).toBeInTheDocument();
      });
    });

    it('shows error when category is not selected', async () => {
      renderForm();

      const dateInput = screen.getByLabelText('Date');
      await user.type(dateInput, '2026-01-15');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '100');

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Test expense');

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Category is required')).toBeInTheDocument();
      });
    });
  });

  describe('Successful Submission', () => {
    it('submits form with valid data', async () => {
      renderForm();

      const dateInput = screen.getByLabelText('Date');
      await user.type(dateInput, '2026-01-15');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '100');

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Test expense');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Expense logged successfully')).toBeInTheDocument();
      });
    });

    it('resets form after successful submission', async () => {
      renderForm();

      const dateInput = screen.getByLabelText('Date');
      await user.type(dateInput, '2026-01-15');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '100');

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Test expense');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByLabelText('Amount')).toHaveValue('');
        expect(screen.getByLabelText('Description')).toHaveValue('');
        expect(screen.getByLabelText('Category')).toHaveValue('');
      });
    });
  });

  describe('AI Category Suggestion', () => {
    it('enables AI button when description and amount are filled', async () => {
      renderForm();

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Groceries');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '50');

      const aiButton = screen.getByLabelText('Get AI category suggestion');
      expect(aiButton).not.toBeDisabled();
    });

    it('calls AI suggestion and sets category', async () => {
      renderForm();

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Groceries');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '50');

      const aiButton = screen.getByLabelText('Get AI category suggestion');
      await user.click(aiButton);

      await waitFor(() => {
        expect(screen.getByText('Suggested: food (85% confidence)')).toBeInTheDocument();
      });

      // Check category was set
      expect(screen.getByLabelText('Category')).toHaveValue('food');
    });

    it('shows error when AI suggestion fails', async () => {
      vi.mocked(await import('@/app/actions/ai')).suggestCategory.mockResolvedValueOnce(null);

      renderForm();

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Groceries');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '50');

      const aiButton = screen.getByLabelText('Get AI category suggestion');
      await user.click(aiButton);

      await waitFor(() => {
        expect(screen.getByText('Failed to get AI suggestion')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows loading state during submission', async () => {
      vi.mocked(await import('@/app/actions/transactions')).createTransaction.mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve({}), 100))
      );

      renderForm();

      const dateInput = screen.getByLabelText('Date');
      await user.type(dateInput, '2026-01-15');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '100');

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Test expense');

      const categorySelect = screen.getByLabelText('Category');
      await user.click(categorySelect);
      await user.click(screen.getByRole('option', { name: 'Food' }));

      const submitButton = screen.getByRole('button', { name: /log expense/i });
      await user.click(submitButton);

      expect(screen.getByText('Logging...')).toBeInTheDocument();
    });

    it('shows loading state during AI suggestion', async () => {
      vi.mocked(await import('@/app/actions/ai')).suggestCategory.mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve({
          category: 'food',
          confidence: 0.8,
          reasoning: 'Test'
        }), 100))
      );

      renderForm();

      const descInput = screen.getByLabelText('Description');
      await user.type(descInput, 'Groceries');

      const amountInput = screen.getByLabelText('Amount');
      await user.type(amountInput, '50');

      const aiButton = screen.getByLabelText('Get AI category suggestion');
      await user.click(aiButton);

      expect(screen.getByTestId('icon-loader2')).toBeInTheDocument();
    });
  });
});