'use client';

import { useSession } from 'next-auth/react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { MoreHorizontal, Edit, Trash2, Plus, Loader2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { format, addDays, isSameDay } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { createAppointment, updateAppointment, deleteAppointment } from '@/app/actions/appointments';

interface Appointment {
  id: string;
  title: string;
  description: string | null;
  startTime: Date | string;
  endTime: Date | string;
  allDay: boolean;
}

interface CalendarComponentProps {
  appointments: Appointment[];
}

export function CalendarComponent({ appointments }: CalendarComponentProps) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter((apt) => isSameDay(new Date(apt.startTime), date));
  };

  const dayAppointments = selectedDate ? getAppointmentsForDate(selectedDate) : [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!session?.user?.id) {
      toast({ title: 'Error', description: 'Please sign in', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData(e.currentTarget);
      const title = formData.get('title') as string;
      const description = formData.get('description') as string;
      const startTime = formData.get('startTime') as string;
      const endTime = formData.get('endTime') as string;

      if (editingAppointment) {
        await updateAppointment(editingAppointment.id, session.user.id, { title, description, startTime, endTime });
        toast({ title: 'Success', description: 'Appointment updated' });
      } else {
        await createAppointment(session.user.id, { title, description, startTime, endTime, allDay: false });
        toast({ title: 'Success', description: 'Appointment created' });
      }
      setDialogOpen(false);
      setEditingAppointment(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save appointment';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!session?.user?.id) {
      toast({ title: 'Error', description: 'Please sign in', variant: 'destructive' });
      return;
    }

    setIsDeleting(id);
    try {
      await deleteAppointment(id, session.user.id);
      toast({ title: 'Success', description: 'Appointment deleted' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete appointment';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h3 className="font-semibold">
            {selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : 'Select a date'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {dayAppointments.length} appointment{dayAppointments.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={() => { setEditingAppointment(null); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Add Appointment
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardContent className="p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-none border-0"
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {dayAppointments.length > 0 ? (
            dayAppointments.map((appointment, index) => (
              <Card key={index} className="border-l-4 border-primary">
                <CardContent className="pt-4 pb-4 pl-4 pr-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{appointment.title}</p>
                      {appointment.description && (
                        <p className="text-sm text-muted-foreground truncate">{appointment.description}</p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(appointment.startTime), 'h:mm a')} -{' '}
                        {format(new Date(appointment.endTime), 'h:mm a')}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setEditingAppointment(appointment); setDialogOpen(true); }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive" 
                          onClick={() => handleDelete(appointment.id)}
                          disabled={isDeleting === appointment.id}
                        >
                          {isDeleting === appointment.id ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <Trash2 className="h-4 w-4 mr-2" />
                          )}
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="pt-8 pb-8 text-center">
                <p className="text-muted-foreground">No appointments for this day</p>
                <Button variant="link" onClick={() => setDialogOpen(true)} className="mt-2">
                  Add your first appointment
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Add/Edit Appointment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingAppointment ? 'Edit Appointment' : 'New Appointment'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                defaultValue={editingAppointment?.title || ''}
                placeholder="Meeting title"
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={editingAppointment?.description || ''}
                placeholder="Optional description"
                rows={3}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="startTime">Start</Label>
                <Input
                  id="startTime"
                  name="startTime"
                  type="datetime-local"
                  defaultValue={editingAppointment ? format(new Date(editingAppointment.startTime), "yyyy-MM-dd'T'HH:mm") : format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                  required
                />
              </div>
              <div>
                <Label htmlFor="endTime">End</Label>
                <Input
                  id="endTime"
                  name="endTime"
                  type="datetime-local"
                  defaultValue={editingAppointment ? format(new Date(editingAppointment.endTime), "yyyy-MM-dd'T'HH:mm") : format(addDays(new Date(), 1), "yyyy-MM-dd'T'HH:mm")}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  editingAppointment ? 'Save Changes' : 'Create Appointment'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}