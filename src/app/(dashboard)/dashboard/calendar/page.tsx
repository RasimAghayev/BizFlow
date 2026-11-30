'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { CalendarComponent } from '@/components/calendar/CalendarComponent';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAppointments, type Appointment } from '@/app/actions/appointments';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export const metadata = {
  title: 'Calendar',
  description: 'Manage your appointments and schedule',
};

export default function CalendarPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchAppointments = async () => {
    if (!session?.user?.id) return;
    
    try {
      setLoading(true);
      const now = new Date();
      const future = new Date();
      future.setMonth(now.getMonth() + 3);
      
      const data = await getAppointments(session.user.id, now.toISOString(), future.toISOString());
      setAppointments(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch appointments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [session?.user?.id, refreshKey]);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">Schedule and manage your appointments</p>
        </div>
        <Button onClick={handleRefresh} disabled={loading}>
          <Plus className="h-4 w-4 mr-2" />
          New Appointment
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appointments</CardTitle>
          <CardDescription>View and manage your upcoming appointments</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-64 bg-muted rounded" />
              <div className="grid gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <div className="h-64 bg-muted rounded" />
                </div>
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-muted rounded" />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <CalendarComponent appointments={appointments} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}