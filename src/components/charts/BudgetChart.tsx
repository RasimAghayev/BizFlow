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

interface BudgetData {
  category: string;
  budgeted: number;
  spent: number;
  remaining: number;
  percentage: number;
  isOverBudget: boolean;
  isAlert: boolean;
}

interface BudgetChartProps {
  data: BudgetData[];
}

const COLORS = {
  budgeted: 'hsl(var(--chart-1))',
  spent: 'hsl(var(--chart-2))',
  remaining: 'hsl(var(--chart-3))',
  overBudget: 'hsl(var(--destructive))',
};

export function BudgetChart({ data }: BudgetChartProps) {
  if (!data.length) {
    return (
      <ChartContainer className="h-64 w-full">
        <div className="flex items-center justify-center h-full text-muted-foreground">
          No budget data available
        </div>
      </ChartContainer>
    );
  }

  const chartData = data.map(d => ({
    category: d.category,
    budgeted: d.budgeted,
    spent: d.spent,
    remaining: Math.max(0, d.remaining),
  }));

  return (
    <ChartContainer className="h-64 w-full" config={{
      budgeted: { label: 'Budgeted', color: COLORS.budgeted },
      spent: { label: 'Spent', color: COLORS.spent },
      remaining: { label: 'Remaining', color: COLORS.remaining },
    }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
          <YAxis
            dataKey="category"
            type="category"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
            width={80}
          />
          <Tooltip content={<ChartTooltipContent />} />
          <Legend />
          <Bar
            dataKey="budgeted"
            fill={COLORS.budgeted}
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          >
            <Cell fill={COLORS.budgeted} />
          </Bar>
          <Bar
            dataKey="spent"
            fill={COLORS.spent}
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          >
            <Cell fill={COLORS.spent} />
          </Bar>
          <Bar
            dataKey="remaining"
            fill={COLORS.remaining}
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          >
            <Cell fill={COLORS.remaining} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}