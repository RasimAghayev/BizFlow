import { CalendarComponent } from '@/components/calendar/CalendarComponent';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAppointments, type Appointment } from '@/app/actions/appointments';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';

export const metadata = {
  title: 'Calendar',
  description: 'Manage your appointments and schedule',
};

export default async function CalendarPage() {
  const now = new Date();
  const future = new Date();
  future.setMonth(now.getMonth() + 3);
  const appointments = await getAppointments(MOCK_USER_ID, now.toISOString(), future.toISOString());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">Schedule and manage your appointments</p>
        </div>
        <Button>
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
          <CalendarComponent appointments={appointments} userId={MOCK_USER_ID} />
        </CardContent>
      </Card>
    </div>
  );
}