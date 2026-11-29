import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAppointments, type Appointment } from '@/services/calendar';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { CalendarComponent } from '@/components/calendar/CalendarComponent';
import { Wallet, TrendingUp, TrendingDown, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const stats = [
  {
    title: 'Total Revenue',
    value: '$12,345.67',
    change: '+12.5%',
    changeType: 'increase' as const,
    icon: Wallet,
  },
  {
    title: 'Total Expenses',
    value: '$8,234.12',
    change: '-3.2%',
    changeType: 'decrease' as const,
    icon: TrendingDown,
  },
  {
    title: 'Net Profit',
    value: '$4,111.55',
    change: '+22.1%',
    changeType: 'increase' as const,
    icon: TrendingUp,
  },
  {
    title: 'Upcoming Appointments',
    value: '5',
    change: 'This week',
    changeType: 'neutral' as const,
    icon: CalendarIcon,
  },
];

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

export default async function DashboardPage() {
  const now = new Date();
  const future = new Date();
  future.setDate(now.getDate() + 30);
  const appointments = await getAppointments(now, future);

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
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
              <RevenueChart />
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