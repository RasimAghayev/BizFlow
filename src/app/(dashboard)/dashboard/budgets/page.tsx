'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { BudgetForm } from '@/components/forms/BudgetForm';
import { BudgetChart } from '@/components/charts/BudgetChart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Download, Filter, Search, Edit, Trash2, AlertTriangle, Target, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getBudgets, getBudgetVsActual, deleteBudget, type Budget } from '@/app/actions/budgets';
import { useToast } from '@/hooks/use-toast';

interface BudgetProgress {
  category: string;
  budgeted: number;
  spent: number;
  remaining: number;
  percentage: number;
  isOverBudget: boolean;
  isAlert: boolean;
  alertThreshold: number;
}

export default function BudgetsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [progress, setProgress] = useState<BudgetProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const fetchData = async () => {
    if (!session?.user?.id) return;

    try {
      setLoading(true);
      const [budgetsData, progressData] = await Promise.all([
        getBudgets(session.user.id),
        getBudgetVsActual(session.user.id, 'monthly'),
      ]);
      setBudgets(budgetsData);
      setProgress(progressData);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch budget data',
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
    setEditingBudget(null);
    setShowForm(true);
  };

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingBudget(null);
    handleRefresh();
  };

  const handleDelete = async (id: string) => {
    if (!session?.user?.id) return;

    try {
      await deleteBudget(id, session.user.id);
      toast({ title: 'Success', description: 'Budget deleted' });
      handleRefresh();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete budget',
        variant: 'destructive',
      });
    }
  };

  const getProgressForBudget = (budget: Budget) => {
    return progress.find(p => p.category === budget.category);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Budgets</h1>
          <p className="text-muted-foreground">Create and manage your spending budgets</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={loading}>
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon"><Filter className="h-4 w-4" /></Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Budget
          </Button>
        </div>
      </div>

      {/* Budget Overview Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Budget vs Actual</CardTitle>
          <CardDescription>Monthly budget overview</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 animate-pulse bg-muted rounded" />
          ) : (
            <BudgetChart data={progress} />
          )}
        </CardContent>
      </Card>

      {/* Budget Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {progress.map((p, index) => (
          <Card key={index} className={cn(p.isOverBudget && 'border-destructive/50')}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{p.category}</p>
                  <p className="text-2xl font-bold text-primary mt-1">
                    {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(p.spent)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    of {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(p.budgeted)} budgeted
                  </p>
                </div>
                <div className="text-right">
                  <div className={cn(
                    'text-2xl font-bold',
                    p.isOverBudget && 'text-destructive',
                    !p.isOverBudget && p.isAlert && 'text-yellow-600',
                    !p.isOverBudget && !p.isAlert && 'text-green-600'
                  )}>
                    {p.percentage.toFixed(1)}%
                  </div>
                  {p.isOverBudget && (
                    <div className="flex items-center gap-1 text-destructive text-xs mt-1">
                      <AlertTriangle className="h-3 w-3" />
                      Over budget
                    </div>
                  )}
                  {p.isAlert && !p.isOverBudget && (
                    <div className="flex items-center gap-1 text-yellow-600 text-xs mt-1">
                      <Target className="h-3 w-3" />
                      Near threshold ({p.alertThreshold}%)
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all duration-300',
                    p.isOverBudget && 'bg-destructive',
                    !p.isOverBudget && p.isAlert && 'bg-yellow-500',
                    !p.isOverBudget && !p.isAlert && 'bg-green-500'
                  )}
                  style={{ width: `${Math.min(p.percentage, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
        {progress.length === 0 && !loading && (
          <Card className="md:col-span-2 lg:col-span-4">
            <CardContent className="py-12 text-center">
              <Target className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <p className="text-muted-foreground mt-4">No budgets set yet</p>
              <Button onClick={handleCreate} className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Budget
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Budgets Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>All Budgets</CardTitle>
            <CardDescription>Manage your budget categories</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input placeholder="Search..." className="w-64" />
            <Select defaultValue="all">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Periods" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Periods</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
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
                  <TableHead>Category</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Budgeted</TableHead>
                  <TableHead>Spent</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {budgets.map((budget) => {
                  const prog = getProgressForBudget(budget);
                  return (
                    <TableRow key={budget.id}>
                      <TableCell className="font-medium capitalize">{budget.category.replace('_', ' ')}</TableCell>
                      <TableCell>
                        <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300')}>
                          {budget.period}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono font-medium">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(budget.amount))}
                      </TableCell>
                      <TableCell className="font-mono font-medium text-red-600 dark:text-red-400">
                        {prog ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(prog.spent) : '$0.00'}
                      </TableCell>
                      <TableCell className="font-mono font-medium">
                        {prog ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(prog.remaining) : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(budget.amount))}
                      </TableCell>
                      <TableCell>
                        {prog ? (
                          <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full transition-all duration-300',
                                prog.isOverBudget && 'bg-destructive',
                                !prog.isOverBudget && prog.isAlert && 'bg-yellow-500',
                                !prog.isOverBudget && !prog.isAlert && 'bg-green-500'
                              )}
                              style={{ width: `${Math.min(prog.percentage, 100)}%` }}
                            />
                          </div>
                        ) : (
                          <div className="w-32 h-2 bg-muted rounded-full" />
                        )}
                      </TableCell>
                      <TableCell>
                        {prog ? (
                          prog.isOverBudget ? (
                            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300')}>
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Over Budget
                            </span>
                          ) : prog.isAlert ? (
                            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300')}>
                              <Target className="h-3 w-3 mr-1" />
                              Alert
                            </span>
                          ) : (
                            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300')}>
                              <Target className="h-3 w-3 mr-1" />
                              On Track
                            </span>
                          )
                        ) : (
                          <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300')}>
                            No Data
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(budget)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(budget.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {budgets.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No budgets created yet
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Budget Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-lg mx-4">
            <Card>
              <CardHeader>
                <CardTitle>{editingBudget ? 'Edit Budget' : 'Create Budget'}</CardTitle>
                <CardDescription>
                  {editingBudget
                    ? `Update budget for ${editingBudget.category.replace('_', ' ')}`
                    : 'Set a new budget for an expense category'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BudgetForm
                  type={editingBudget ? 'edit' : 'create'}
                  initialData={editingBudget ? { category: editingBudget.category, amount: editingBudget.amount, period: editingBudget.period, startDate: editingBudget.startDate, endDate: editingBudget.endDate ?? undefined, alertThreshold: editingBudget.alertThreshold ?? '80', id: editingBudget.id } : undefined}
                  onSuccess={handleFormSuccess}
                  onCancel={() => { setShowForm(false); setEditingBudget(null); }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}