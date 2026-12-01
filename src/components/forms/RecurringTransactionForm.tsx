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
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createRecurringTransaction, updateRecurringTransaction } from '@/app/actions/recurring-transactions';
import { transactionCategorySchema } from '@/lib/validations/transaction';

const recurringTransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: transactionCategorySchema,
  amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, 'Amount must be positive'),
  description: z.string().max(500, 'Description too long').optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'yearly']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  isActive: z.boolean().default(true),
});

type RecurringTransactionFormData = z.infer<typeof recurringTransactionSchema>;

const incomeCategories = [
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

const frequencyOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

interface RecurringTransactionFormProps {
  initialData?: RecurringTransactionFormData & { id: string };
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function RecurringTransactionForm({ initialData, onSuccess, onCancel }: RecurringTransactionFormProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = !!initialData?.id;

  const categories = initialData?.type === 'income' ? incomeCategories : expenseCategories;

  const form = useForm<RecurringTransactionFormData>({
    resolver: zodResolver(recurringTransactionSchema),
    defaultValues: {
      type: 'expense',
      category: '',
      amount: '',
      description: '',
      frequency: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      isActive: true,
      ...initialData,
    },
    watch: ['type'],
  });

  const watchedType = form.watch('type');
  const currentCategories = watchedType === 'income' ? incomeCategories : expenseCategories;

  // Update categories when type changes
  useEffect(() => {
    if (form.getValues('category') && !currentCategories.find(c => c.value === form.getValues('category'))) {
      form.setValue('category', '');
    }
  }, [watchedType, currentCategories, form]);

  const onSubmit = async (data: RecurringTransactionFormData) => {
    if (!session?.user?.id) {
      toast({
        title: 'Error',
        description: 'Please sign in to manage recurring transactions',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const amount = parseFloat(data.amount);

      if (isEdit) {
        await updateRecurringTransaction(initialData!.id, session.user.id, {
          ...data,
          amount,
        });
        toast({ title: 'Success', description: 'Recurring transaction updated' });
      } else {
        await createRecurringTransaction(session.user.id, {
          ...data,
          amount,
        });
        toast({ title: 'Success', description: 'Recurring transaction created' });
      }

      form.reset({
        type: 'expense',
        category: '',
        amount: '',
        description: '',
        frequency: 'monthly',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        isActive: true,
      });

      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to ${isEdit ? 'update' : 'create'} recurring transaction. Please try again.`;
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="type">Type</Label>
          <Select
            value={form.getValues('type')}
            onValueChange={(value) => form.setValue('type', value as 'income' | 'expense')}
          >
            <SelectTrigger id="type">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="frequency">Frequency</Label>
          <Select
            value={form.getValues('frequency')}
            onValueChange={(value) => form.setValue('frequency', value as any)}
          >
            <SelectTrigger id="frequency">
              <SelectValue placeholder="Select frequency" />
            </SelectTrigger>
            <SelectContent>
              {frequencyOptions.map((freq) => (
                <SelectItem key={freq.value} value={freq.value}>
                  {freq.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="category">Category</Label>
        <Select
          value={form.getValues('category')}
          onValueChange={(value) => form.setValue('category', value)}
          disabled={currentCategories.length === 0}
        >
          <SelectTrigger id="category" className={cn(form.formState.errors.category && 'border-destructive')}>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {currentCategories.map((category) => (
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

      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>

      <div>
        <Label htmlFor="endDate">End Date (Optional)</Label>
        <Input
          id="endDate"
          type="date"
          {...form.register('endDate')}
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Optional description"
          rows={3}
          {...form.register('description')}
          className={cn(form.formState.errors.description && 'border-destructive')}
        />
        {form.formState.errors.description && (
          <p className="text-sm text-destructive mt-1">{form.formState.errors.description.message}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            isEdit ? 'Update Recurring' : 'Create Recurring'
          )}
        </Button>
      </div>
    </form>
  );
}