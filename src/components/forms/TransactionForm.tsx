'use client';

import { useSession } from 'next-auth/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { suggestCategory } from '@/app/actions/ai';
import { createTransaction } from '@/app/actions/transactions';

const transactionSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
});

type TransactionFormData = z.input<typeof transactionSchema>;

const revenueCategories = [
  { value: 'salary', label: 'Salary' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'investment', label: 'Investment' },
  { value: 'other_income', label: 'Other Income' },
];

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

interface TransactionFormProps {
  type: 'revenue' | 'expense';
  onSuccess?: () => void;
}

export function TransactionForm({ type, onSuccess }: TransactionFormProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAISuggesting, setIsAISuggesting] = useState(false);

  const categories = type === 'revenue' ? revenueCategories : expenseCategories;

  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      amount: '',
      description: '',
      category: '',
    },
  });

  const onSubmit = async (data: TransactionFormData) => {
    if (!session?.user?.id) {
      toast({
        title: 'Error',
        description: 'Please sign in to log transactions',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const amount = parseFloat(data.amount);
      
      await createTransaction(session.user.id, {
        type: type === 'revenue' ? 'income' : 'expense',
        category: data.category as any,
        amount,
        description: data.description,
        date: data.date,
      });

      toast({
        title: 'Success',
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} logged successfully`,
      });

      form.reset({
        date: new Date().toISOString().split('T')[0],
        amount: '',
        description: '',
        category: '',
      });

      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to log ${type}. Please try again.`;
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAISuggest = async () => {
    const description = form.getValues('description');
    const amountStr = form.getValues('amount');
    const amount = amountStr ? parseFloat(amountStr) : 0;
    
    if (!description) {
      toast({
        title: 'Error',
        description: 'Please enter a description first',
        variant: 'destructive',
      });
      return;
    }
    if (!amount || amount <= 0) {
      toast({
        title: 'Error',
        description: 'Please enter an amount first',
        variant: 'destructive',
      });
      return;
    }

    setIsAISuggesting(true);
    try {
      const result = await suggestCategory(description, amount);
      if (result) {
        form.setValue('category', result.category);
        toast({
          title: 'AI Suggestion',
          description: `Suggested: ${result.category} (${Math.round(result.confidence * 100)}% confidence)`,
        });
      } else {
        toast({
          title: 'Error',
          description: 'Failed to get AI suggestion',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to get AI suggestion',
        variant: 'destructive',
      });
    } finally {
      setIsAISuggesting(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            {...form.register('date')}
            className={cn(form.formState.errors.date && 'border-destructive')}
          />
          {form.formState.errors.date && (
            <p className="text-sm text-destructive mt-1">{form.formState.errors.date.message}</p>
          )}
        </div>
        <div>
          <Label htmlFor="amount">Amount</Label>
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
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Enter transaction description"
          rows={3}
          {...form.register('description')}
          className={cn(form.formState.errors.description && 'border-destructive')}
        />
        {form.formState.errors.description && (
          <p className="text-sm text-destructive mt-1">{form.formState.errors.description.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="category">Category</Label>
        <div className="flex gap-2">
          <Select
            value={form.getValues('category')}
            onValueChange={(value) => form.setValue('category', value)}
          >
            <SelectTrigger id="category" className={cn(form.formState.errors.category && 'border-destructive')}>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.value} value={category.value}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleAISuggest}
            disabled={isAISuggesting || !form.getValues('description') || !form.getValues('amount')}
            aria-label="Get AI category suggestion"
          >
            {isAISuggesting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </Button>
        </div>
        {form.formState.errors.category && (
          <p className="text-sm text-destructive mt-1">{form.formState.errors.category.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Logging...
          </>
        ) : (
          `Log ${type.charAt(0).toUpperCase() + type.slice(1)}`
        )}
      </Button>
    </form>
  );
}