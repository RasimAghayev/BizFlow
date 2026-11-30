'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { CalendarComponent } from '@/components/calendar/CalendarComponent';
import { Wallet, TrendingUp, TrendingDown, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardData } from '@/hooks/use-dashboard-data';

const statCards = [
  {
    title: 'Total Revenue',
    change: 'This month',
    changeType: 'increase' as const,
    icon: Wallet,
  },
  {
    title: 'Total Expenses',
    change: 'This month',
    changeType: 'decrease' as const,
    icon: TrendingDown,
  },
  {
    title: 'Net Profit',
    change: 'This month',
    changeType: 'increase' as const,
    icon: TrendingUp,
  },
  {
    title: 'Upcoming Appointments',
    change: 'Next 30 days',
    changeType: 'neutral' as const,
    icon: CalendarIcon,
  },
] as const;

function StatCard({ title, value, change, changeType, icon: Icon }: {
  title: string;
  value: string;
  change: string;
  changeType: 'increase' | 'decrease' | 'neutral';
  icon: React.ComponentType<{ className?: string }>;
}) {
  const changeColors = {
    increase: 'text-green-600 dark:text-green-400',
    decrease: 'text-red-600 dark:text-red-400',
    neutral: 'text-muted-foreground',
  };
  const changeIcons = {
    increase: TrendingUp,
    decrease: TrendingDown,
    neutral: CalendarIcon,
  };

  const ChangeIcon = changeIcons[changeType];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className={cn('text-xs', changeColors[changeType])}>
          <ChangeIcon className="h-3 w-3 inline-block mr-1" />
          {change}
        </p>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data, loading, error } = useDashboardData();

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="h-24 animate-pulse bg-muted" />
            </Card>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
          <div className="col-span-1 md:col-span-2 lg:col-span-4">
            <Card>
              <CardContent className="h-64 animate-pulse bg-muted" />
            </Card>
          </div>
          <div className="col-span-1 md:col-span-2 lg:col-span-3 space-y-4">
            <Card><CardContent className="h-48 animate-pulse bg-muted" /></Card>
            <Card><CardContent className="h-48 animate-pulse bg-muted" /></Card>
          </div>
        </div>
        <Card><CardContent className="h-48 animate-pulse bg-muted" /></Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const { stats, appointments, monthlyData } = data;

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const valueMap = [
            `$${stats.totalIncome.toLocaleString()}`,
            `$${stats.totalExpense.toLocaleString()}`,
            `$${stats.balance.toLocaleString()}`,
            `${appointments.length}`,
          ];
          return <StatCard key={stat.title} {...stat} value={valueMap[index]} />;
        })}
      </div>

      {/* Charts & Forms */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <div className="col-span-1 md:col-span-2 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Overview</CardTitle>
              <CardDescription>Monthly revenue trend</CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart data={monthlyData} />
            </CardContent>
          </Card>
        </div>

        <div className="col-span-1 md:col-span-2 lg:col-span-3 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Log Revenue</CardTitle>
              <CardDescription>Record your income transactions</CardDescription>
            </CardHeader>
            <CardContent>
              <TransactionForm type="revenue" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Log Expense</CardTitle>
              <CardDescription>Record your expense transactions</CardDescription>
            </CardHeader>
            <CardContent>
              <TransactionForm type="expense" />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Calendar */}
      <Card>
        <CardHeader>
          <CardTitle>Upcoming Appointments</CardTitle>
          <CardDescription>Schedule and view your appointments</CardDescription>
        </CardHeader>
        <CardContent>
          <CalendarComponent appointments={appointments} />
        </CardContent>
      </Card>
    </div>
  );
}