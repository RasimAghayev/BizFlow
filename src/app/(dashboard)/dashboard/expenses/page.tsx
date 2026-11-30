import { TransactionForm } from '@/components/forms/TransactionForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Download, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getTransactions } from '@/app/actions/transactions';

const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';

export const metadata = {
  title: 'Expenses',
  description: 'Track and manage your expenses',
};

async function getExpenseData() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const startDate = startOfYear.toISOString().split('T')[0];

  const transactions = await getTransactions(MOCK_USER_ID, startDate);
  return transactions
    .filter(t => t.type === 'expense')
    .map(t => ({
      id: t.id,
      date: t.date.toISOString().split('T')[0],
      description: t.description || '',
      category: t.category,
      amount: Number(t.amount),
    }));
}

export default async function ExpensesPage() {
  const expenseData = await getExpenseData();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground">Track and manage your expenses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon"><Download className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon"><Filter className="h-4 w-4" /></Button>
          <Button><Plus className="h-4 w-4 mr-2" />Add Expense</Button>
        </div>
      </div>

      {/* Add Expense Form */}
      <Card>
        <CardHeader>
          <CardTitle>Log New Expense</CardTitle>
          <CardDescription>Record a new expense transaction</CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm type="expense" userId={MOCK_USER_ID} />
        </CardContent>
      </Card>

      {/* Expense Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Expenses</CardTitle>
            <CardDescription>Your latest expense transactions</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input placeholder="Search..." className="w-64" />
            <Select defaultValue="all">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="housing">Housing</SelectItem>
                <SelectItem value="food">Food</SelectItem>
                <SelectItem value="transportation">Transportation</SelectItem>
                <SelectItem value="utilities">Utilities</SelectItem>
                <SelectItem value="entertainment">Entertainment</SelectItem>
                <SelectItem value="healthcare">Healthcare</SelectItem>
                <SelectItem value="shopping">Shopping</SelectItem>
                <SelectItem value="education">Education</SelectItem>
                <SelectItem value="other_expense">Other Expense</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenseData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{format(new Date(item.date), 'MMM d, yyyy')}</TableCell>
                  <TableCell className="font-medium">{item.description}</TableCell>
                  <TableCell>
                    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300')}>
                      {item.category}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-red-600 dark:text-red-400">
                    ${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Search className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {expenseData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No expense transactions yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}