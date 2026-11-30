'use client';

import { useSession } from 'next-auth/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createBudget, updateBudget } from '@/app/actions/budgets';
import { suggestBudgets } from '@/app/actions/ai-budgets';
import { transactionCategorySchema } from '@/lib/validations/transaction';

const budgetSchema = z.object({
  category: z.string().min(1, 'Category is required'),
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  period: z.enum(['weekly', 'monthly', 'quarterly', 'yearly']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  alertThreshold: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0 && parseFloat(val) <= 100, 'Alert threshold must be between 1 and 100').default('80'),
});

type BudgetFormData = z.infer<typeof budgetSchema>;

const expenseCategories = [
  { value: 'housing', label: 'Housing' },
  { value: 'food', label: 'Food' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'education', label: 'Education' },
  { value: 'other_expense', label: 'Other Expense' },
];

const periodOptions = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

interface BudgetFormProps {
  type: 'create' | 'edit';
  initialData?: BudgetFormData & { id: string };
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function BudgetForm({ type, initialData, onSuccess, onCancel }: BudgetFormProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAISuggesting, setIsAISuggesting] = useState(false);

  const form = useForm<BudgetFormData>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category: '',
      amount: '',
      period: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      alertThreshold: '80',
      ...initialData,
    },
  });

  const onSubmit = async (data: BudgetFormData) => {
    if (!session?.user?.id) {
      toast({
        title: 'Error',
        description: 'Please sign in to manage budgets',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const amount = parseFloat(data.amount);
      const alertThreshold = parseFloat(data.alertThreshold);

      if (type === 'create') {
        await createBudget(session.user.id, {
          ...data,
          amount,
          alertThreshold,
        });
        toast({ title: 'Success', description: 'Budget created successfully' });
      } else {
        await updateBudget(initialData!.id, session.user.id, {
          ...data,
          amount,
          alertThreshold,
        });
        toast({ title: 'Success', description: 'Budget updated successfully' });
      }

      form.reset({
        category: '',
        amount: '',
        period: 'monthly',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        alertThreshold: '80',
      });

      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to ${type} budget. Please try again.`;
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAISuggest = async () => {
    if (!session?.user?.id) {
      toast({ title: 'Error', description: 'Please sign in', variant: 'destructive' });
      return;
    }

    setIsAISuggesting(true);
    try {
      const result = await suggestBudgets(session.user.id);
      if (result && result.suggestedBudgets.length > 0) {
        // Set the first suggestion (or could show a dialog to pick)
        const suggestion = result.suggestedBudgets[0];
        form.setValue('category', suggestion.category);
        form.setValue('amount', suggestion.suggestedAmount.toFixed(2));
        
        toast({
          title: 'AI Budget Suggestion',
          description: `Suggested ${suggestion.category}: $${suggestion.suggestedAmount.toLocaleString()} (${Math.round(suggestion.confidence * 100)}% confidence)`,
        });
      } else {
        toast({ title: 'Error', description: 'Failed to get AI suggestion', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to get AI suggestion', variant: 'destructive' });
    } finally {
      setIsAISuggesting(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select
            value={form.getValues('category')}
            onValueChange={(value) => form.setValue('category', value)}
          >
            <SelectTrigger id="category" className={cn(form.formState.errors.category && 'border-destructive')}>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {expenseCategories.map((category) => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.category && (
            <p className="text-sm text-destructive mt-1">{form.formState.errors.category.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="period">Period</Label>
          <Select
            value={form.getValues('period')}
            onValueChange={(value) => form.setValue('period', value)}
          >
            <SelectTrigger id="period">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map((period) => (
                <SelectItem key={period.value} value={period.value}>
                  {period.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="amount">Budget Amount</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            {...form.register('amount')}
            className={cn(form.formState.errors.amount && 'border-destructive')}
          />
          {form.formState.errors.amount && (
            <p className="text-sm text-destructive mt-1">{form.formState.errors.amount.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="alertThreshold">Alert Threshold (%)</Label>
          <Input
            id="alertThreshold"
            type="number"
            step="1"
            min="1"
            max="100"
            placeholder="80"
            {...form.register('alertThreshold')}
            className={cn(form.formState.errors.alertThreshold && 'border-destructive')}
          />
          {form.formState.errors.alertThreshold && (
            <p className="text-sm text-destructive mt-1">{form.formState.errors.alertThreshold.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            {...form.register('startDate')}
            className={cn(form.formState.errors.startDate && 'border-destructive')}
          />
          {form.formState.errors.startDate && (
            <p className="text-sm text-destructive mt-1">{form.formState.errors.startDate.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="endDate">End Date (Optional)</Label>
          <Input
            id="endDate"
            type="date"
            {...form.register('endDate')}
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={handleAISuggest} disabled={isAISuggesting || !session?.user?.id}>
          {isAISuggesting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              AI Suggest Budget
            </>
          )}
        </Button>
        {type === 'edit' && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            type === 'create' ? 'Create Budget' : 'Update Budget'
          )}
        </Button>
      </div>
    </form>
  );
}