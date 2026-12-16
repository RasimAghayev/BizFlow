'use server';

import { db } from '@/db';
import { appointments, type NewAppointment, type Appointment } from '@/db/schema';

export type { Appointment } from '@/db/schema';
import { eq, desc, and, gte, lte } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const appointmentSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  allDay: z.boolean().default(false),
});

export async function getAppointments(
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<Appointment[]> {
  try {
    const conditions = [eq(appointments.userId, userId)];
    
    if (startDate) {
      conditions.push(gte(appointments.startTime, new Date(startDate)));
    }
    if (endDate) {
      conditions.push(lte(appointments.startTime, new Date(endDate)));
    }

    return await db
      .select()
      .from(appointments)
      .where(and(...conditions))
      .orderBy(appointments.startTime);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    throw new Error('Failed to fetch appointments');
  }
}

export async function getAppointmentById(id: string, userId: string): Promise<Appointment | null> {
  try {
    const result = await db
      .select()
      .from(appointments)
      .where(and(eq(appointments.id, id), eq(appointments.userId, userId)))
      .limit(1);
    return result[0] || null;
  } catch (error) {
    console.error('Error fetching appointment:', error);
    throw new Error('Failed to fetch appointment');
  }
}

export async function createAppointment(userId: string, data: NewAppointment): Promise<Appointment> {
  try {
    const validated = appointmentSchema.parse(data);
    const result = await db
      .insert(appointments)
      .values({ ...validated, userId, startTime: new Date(validated.startTime), endTime: new Date(validated.endTime) })
      .returning();
    
    revalidatePath('/dashboard/calendar');
    revalidatePath('/dashboard');
    
    return result[0];
  } catch (error) {
    console.error('Error creating appointment:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.issues.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to create appointment');
  }
}

export async function updateAppointment(
  id: string,
  userId: string,
  data: Partial<NewAppointment>
): Promise<Appointment | null> {
  try {
    const validated = appointmentSchema.partial().parse(data);
    const updateData = { ...validated, updatedAt: new Date() } as { startTime?: Date; endTime?: Date; updatedAt: Date; title?: string; description?: string; allDay?: boolean };
    if (validated.startTime) updateData.startTime = new Date(validated.startTime);
    if (validated.endTime) updateData.endTime = new Date(validated.endTime);
    const result = await db
      .update(appointments)
      .set(updateData)
      .where(and(eq(appointments.id, id), eq(appointments.userId, userId)))
      .returning();
    
    revalidatePath('/dashboard/calendar');
    revalidatePath('/dashboard');
    
    return result[0] || null;
  } catch (error) {
    console.error('Error updating appointment:', error);
    if (error instanceof z.ZodError) {
      throw new Error(`Validation error: ${error.issues.map(e => e.message).join(', ')}`);
    }
    throw new Error('Failed to update appointment');
  }
}

export async function deleteAppointment(id: string, userId: string): Promise<boolean> {
  try {
    const result = await db
      .delete(appointments)
      .where(and(eq(appointments.id, id), eq(appointments.userId, userId)))
      .returning({ id: appointments.id });
    
    revalidatePath('/dashboard/calendar');
    revalidatePath('/dashboard');
    
    return result.length > 0;
  } catch (error) {
    console.error('Error deleting appointment:', error);
    throw new Error('Failed to delete appointment');
  }
}

export async function getAppointmentsForDate(userId: string, date: string): Promise<Appointment[]> {
  try {
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    return await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.userId, userId),
          gte(appointments.startTime, startOfDay),
          lte(appointments.startTime, endOfDay)
        )
      )
      .orderBy(appointments.startTime);
  } catch (error) {
    console.error('Error fetching appointments for date:', error);
    throw new Error('Failed to fetch appointments for date');
  }
}