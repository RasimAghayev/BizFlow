'use client';

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { cn } from '@/lib/utils';

interface RevenueChartData {
  month: string;
  revenue: number;
  expenses: number;
}

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))'];

interface RevenueChartProps {
  data?: RevenueChartData[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const chartData = data?.length ? data : [
    { month: 'Jan', revenue: 4000, expenses: 2400 },
    { month: 'Feb', revenue: 3000, expenses: 1398 },
    { month: 'Mar', revenue: 2000, expenses: 9800 },
    { month: 'Apr', revenue: 2780, expenses: 3908 },
    { month: 'May', revenue: 1890, expenses: 4800 },
    { month: 'Jun', revenue: 2390, expenses: 3800 },
    { month: 'Jul', revenue: 3490, expenses: 4300 },
    { month: 'Aug', revenue: 4000, expenses: 4500 },
    { month: 'Sep', revenue: 3200, expenses: 3900 },
    { month: 'Oct', revenue: 4500, expenses: 4200 },
    { month: 'Nov', revenue: 5200, expenses: 4800 },
    { month: 'Dec', revenue: 6000, expenses: 5200 },
  ];

  return (
    <ChartContainer className="h-64 w-full" config={{ revenue: { label: 'Revenue', color: COLORS[0] }, expenses: { label: 'Expenses', color: COLORS[1] } }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis
            dataKey="month"
            type="category"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            width={60}
          />
          <Tooltip content={<ChartTooltipContent />} />
          <Legend />
          <Bar
            dataKey="revenue"
            fill="hsl(var(--chart-1))"
            radius={[0, 4, 4, 0]}
            maxBarSize={32}
          >
            <Cell fill="hsl(var(--chart-1))" />
          </Bar>
          <Bar
            dataKey="expenses"
            fill="hsl(var(--chart-2))"
            radius={[0, 4, 4, 0]}
            maxBarSize={32}
          >
            <Cell fill="hsl(var(--chart-2))" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}