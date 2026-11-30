'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { getTransactionStats, getMonthlyRevenueData } from '@/app/actions/transactions';
import { getAppointments, type Appointment } from '@/app/actions/appointments';

interface DashboardData {
  stats: {
    totalIncome: number;
    totalExpense: number;
    balance: number;
  };
  appointments: Appointment[];
  monthlyData: { month: string; revenue: number; expenses: number }[];
}

export function useDashboardData() {
  const { data: session } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.id) {
      setLoading(false);
      return;
    }

    async function fetchData() {
      try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startDate = startOfMonth.toISOString().split('T')[0];

        const [stats, appointments, monthlyData] = await Promise.all([
          getTransactionStats(session.user.id, startDate),
          getAppointments(session.user.id, now.toISOString(), new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()),
          getMonthlyRevenueData(session.user.id, 12),
        ]);

        setData({ stats, appointments, monthlyData });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [session?.user?.id]);

  return { data, loading, error };
}