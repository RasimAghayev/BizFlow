'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Download, Filter, Search, Edit, Trash2, RotateCcw, Loader2, ToggleLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getRecurringTransactions, getUpcomingRecurringTransactions, deleteRecurringTransaction, toggleRecurringTransaction, processDueRecurringTransactions, type RecurringTransaction } from '@/app/actions/recurring-transactions';
import { useToast } from '@/hooks/use-toast';
import { RecurringTransactionForm } from '@/components/forms/RecurringTransactionForm';

function mapToFormData(transaction: RecurringTransaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    category: transaction.category,
    amount: transaction.amount,
    description: transaction.description ?? undefined,
    frequency: transaction.frequency,
    startDate: transaction.startDate,
    endDate: transaction.endDate ?? undefined,
    isActive: transaction.isActive,
  };
}

export default function RecurringPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [upcoming, setUpcoming] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<RecurringTransaction | null>(null);

  const fetchData = async () => {
    if (!session?.user?.id) return;

    try {
      setLoading(true);
      const [recurring, upcomingData] = await Promise.all([
        getRecurringTransactions(session.user.id),
        getUpcomingRecurringTransactions(session.user.id, 30),
      ]);
      setRecurringTransactions(recurring);
      setUpcoming(upcomingData);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch recurring transactions',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [session?.user?.id, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  const handleCreate = () => {
    setEditingTransaction(null);
    setShowForm(true);
  };

  const handleEdit = (transaction: RecurringTransaction) => {
    setEditingTransaction(transaction);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingTransaction(null);
    handleRefresh();
  };

  const handleDelete = async (id: string) => {
    if (!session?.user?.id) return;

    try {
      await deleteRecurringTransaction(id, session.user.id);
      toast({ title: 'Success', description: 'Recurring transaction deleted' });
      handleRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete recurring transaction',
        variant: 'destructive',
      });
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    if (!session?.user?.id) return;

    try {
      await toggleRecurringTransaction(id, session.user.id);
      toast({ title: 'Success', description: isActive ? 'Activated' : 'Deactivated' });
      handleRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update recurring transaction',
        variant: 'destructive',
      });
    }
  };

  const handleProcessDue = async () => {
    if (!session?.user?.id) return;

    try {
      const results = await processDueRecurringTransactions(session.user.id);
      toast({ title: 'Success', description: `Processed ${results.length} due transactions` });
      handleRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to process due transactions',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recurring Transactions</h1>
          <p className="text-muted-foreground">Manage your recurring income and expenses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={loading}>
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon"><Filter className="h-4 w-4" /></Button>
          <Button variant="outline" onClick={handleProcessDue} disabled={loading}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Process Due
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Recurring
          </Button>
        </div>
      </div>

      {/* Upcoming Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Upcoming (Next 30 Days)</CardTitle>
            <CardDescription>Recurring transactions due soon</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse bg-muted rounded" />
              ))}
            </div>
          ) : upcoming.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Next Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {upcoming.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{format(new Date(item.nextOccurrence), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', item.type === 'income' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300')}>
                        {item.type}
                      </span>
                    </TableCell>
                    <TableCell className="capitalize">{item.category.replace('_', ' ')}</TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {item.type === 'income' ? '+' : '-'}{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(item.amount))}
                    </TableCell>
                    <TableCell className="capitalize">{item.frequency}</TableCell>
                    <TableCell>{item.description || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">No upcoming recurring transactions</p>
          )}
        </CardContent>
      </Card>

      {/* All Recurring Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>All Recurring Transactions</CardTitle>
            <CardDescription>Manage your recurring transaction rules</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input placeholder="Search..." className="w-64" />
            <Select defaultValue="all">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse bg-muted rounded" />
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Next Occurrence</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recurringTransactions.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', item.type === 'income' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300')}>
                        {item.type}
                      </span>
                    </TableCell>
                    <TableCell className="capitalize">{item.category.replace('_', ' ')}</TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {item.type === 'income' ? '+' : '-'}{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(item.amount))}
                    </TableCell>
                    <TableCell className="capitalize">{item.frequency}</TableCell>
                    <TableCell>{format(new Date(item.startDate), 'MMM d, yyyy')}</TableCell>
                    <TableCell>{format(new Date(item.nextOccurrence), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="icon"
                        className={cn('h-8 w-8', item.isActive && 'bg-green-100 text-green-800')}
                        onClick={() => handleToggle(item.id, item.isActive)}
                        aria-label={item.isActive ? 'Deactivate' : 'Activate'}
                      >
                        <ToggleLeft className={cn('h-4 w-4', item.isActive && 'text-green-600')} />
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(item)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {recurringTransactions.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No recurring transactions yet
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-lg mx-4">
            <Card>
              <CardHeader>
                <CardTitle>{editingTransaction ? 'Edit Recurring Transaction' : 'Create Recurring Transaction'}</CardTitle>
                <CardDescription>
                  {editingTransaction
                    ? `Update recurring ${editingTransaction.type} for ${editingTransaction.category.replace('_', ' ')}`
                    : 'Set up a new recurring income or expense'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RecurringTransactionForm
                  initialData={editingTransaction ? mapToFormData(editingTransaction) : undefined}
                  onSuccess={handleFormSuccess}
                  onCancel={() => { setShowForm(false); setEditingTransaction(null); }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}