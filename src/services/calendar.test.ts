import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAppointments, getAppointmentsForDate, type Appointment } from '@/services/calendar';

describe('Calendar Service', () => {
  const mockAppointments: Appointment[] = [
    {
      id: '1',
      title: 'Team Meeting',
      description: 'Weekly sync',
      start: new Date('2026-01-15T10:00:00Z'),
      end: new Date('2026-01-15T11:00:00Z'),
    },
    {
      id: '2',
      title: 'Client Call',
      description: 'Project kickoff',
      start: new Date('2026-01-15T14:00:00Z'),
      end: new Date('2026-01-15T15:00:00Z'),
    },
    {
      id: '3',
      title: 'Doctor Appointment',
      description: 'Annual checkup',
      start: new Date('2026-01-20T09:00:00Z'),
      end: new Date('2026-01-20T10:00:00Z'),
    },
  ];

  describe('getAppointments', () => {
    it('returns all appointments within date range', async () => {
      const start = new Date('2026-01-10');
      const end = new Date('2026-01-25');

      const result = await getAppointments(start, end);

      expect(result).toHaveLength(3);
      expect(result[0].title).toBe('Team Meeting');
      expect(result[2].title).toBe('Doctor Appointment');
    });

    it('returns empty array when no appointments in range', async () => {
      const start = new Date('2026-02-01');
      const end = new Date('2026-02-28');

      const result = await getAppointments(start, end);

      expect(result).toHaveLength(0);
    });

    it('returns hardcoded mock data regardless of range (documented gap)', async () => {
      // This test documents the current behavior - the mock doesn't filter by date
      const start = new Date('2026-01-10');
      const end = new Date('2026-01-25');

      const result = await getAppointments(start, end);

      // Current implementation returns all mock appointments
      expect(result).toHaveLength(3);
    });
  });

  describe('getAppointmentsForDate', () => {
    it('filters appointments for a specific date', () => {
      const date = new Date('2026-01-15');

      const result = getAppointmentsForDate(date, mockAppointments);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Team Meeting');
      expect(result[1].title).toBe('Client Call');
    });

    it('returns empty array for date with no appointments', () => {
      const date = new Date('2026-01-10');

      const result = getAppointmentsForDate(date, mockAppointments);

      expect(result).toHaveLength(0);
    });

    it('handles appointments at midnight boundaries', () => {
      const midnightApps: Appointment[] = [
        {
          id: '4',
          title: 'Midnight Event',
          start: new Date('2026-01-15T00:00:00Z'),
          end: new Date('2026-01-15T01:00:00Z'),
        },
      ];

      const result = getAppointmentsForDate(new Date('2026-01-15'), midnightApps);
      expect(result).toHaveLength(1);
    });
  });
});