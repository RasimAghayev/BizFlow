import { TransactionForm } from '@/components/forms/TransactionForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Download, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const revenueData = [
  { id: '1', date: '2026-01-15', description: 'Website Design Project', category: 'Services', amount: 2500.00 },
  { id: '2', date: '2026-01-10', description: 'Monthly Subscription', category: 'Subscriptions', amount: 299.00 },
  { id: '3', date: '2026-01-05', description: 'Product Sales', category: 'Products', amount: 1250.50 },
  { id: '4', date: '2026-01-02', description: 'Consulting Hours', category: 'Consulting', amount: 1800.00 },
];

export const metadata = {
  title: 'Revenue',
  description: 'Track and manage your revenue',
};

export default function RevenuePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Revenue</h1>
          <p className="text-muted-foreground">Track and manage your income</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon"><Download className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon"><Filter className="h-4 w-4" /></Button>
          <Button><Plus className="h-4 w-4 mr-2" />Add Revenue</Button>
        </div>
      </div>

      {/* Add Revenue Form */}
      <Card>
        <CardHeader>
          <CardTitle>Log New Revenue</CardTitle>
          <CardDescription>Record a new revenue transaction</CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm type="revenue" />
        </CardContent>
      </Card>

      {/* Revenue Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Revenue</CardTitle>
            <CardDescription>Your latest revenue transactions</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input placeholder="Search..." className="w-64" />
            <Select defaultValue="all">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Services">Services</SelectItem>
                <SelectItem value="Products">Products</SelectItem>
                <SelectItem value="Consulting">Consulting</SelectItem>
                <SelectItem value="Subscriptions">Subscriptions</SelectItem>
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
              {revenueData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{format(new Date(item.date), 'MMM d, yyyy')}</TableCell>
                  <TableCell className="font-medium">{item.description}</TableCell>
                  <TableCell>
                    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300')}>
                      {item.category}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-green-600 dark:text-green-400">
                    ${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Search className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}