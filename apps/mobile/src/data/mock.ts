/**
 * Demo data so every screen works before Supabase is connected.
 * Shapes match packages/rules types; replace with API calls feature by feature.
 */
import { addDays, addHours, type ClassSession, type StyleHistoryItem, type Subscription } from '@fam/rules';

export const halls = [
  { id: 'bat-yam', name: 'Bat Yam', address: 'Bat Yam' },
  { id: 'petah-tikva', name: 'Petah Tikva', address: 'Petah Tikva' },
];

export const styles = [
  { id: 'heels', name: 'High Heels' },
  { id: 'hiphop', name: 'Girly Hip-Hop' },
  { id: 'lady', name: 'Lady Dance' },
];

export const teachers = [
  { id: 't1', name: 'Natali Gitelman' },
  { id: 't2', name: 'Tanya Savochkina' },
  { id: 't3', name: 'Roman Gorbunov' },
];

const now = new Date();
const at = (dayOffset: number, hour: number) => {
  const d = addDays(now, dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
};

export interface SessionView extends ClassSession {
  teacherId: string;
  durationMin: number;
}

export const sessions: SessionView[] = [
  { id: 's1', styleId: 'lady', hallId: 'petah-tikva', teacherId: 't3', startsAt: at(0, 19), durationMin: 60, capacity: 12, bookedCount: 8, status: 'scheduled' },
  { id: 's2', styleId: 'heels', hallId: 'bat-yam', teacherId: 't1', startsAt: at(0, 19), durationMin: 60, capacity: 12, bookedCount: 5, status: 'scheduled' },
  { id: 's3', styleId: 'heels', hallId: 'bat-yam', teacherId: 't2', startsAt: at(0, 20), durationMin: 60, capacity: 12, bookedCount: 0, status: 'cancelled' },
  { id: 's4', styleId: 'hiphop', hallId: 'petah-tikva', teacherId: 't1', startsAt: at(0, 21), durationMin: 60, capacity: 12, bookedCount: 6, status: 'scheduled' },
  { id: 's5', styleId: 'heels', hallId: 'bat-yam', teacherId: 't2', startsAt: at(1, 19), durationMin: 60, capacity: 12, bookedCount: 11, status: 'scheduled' },
  { id: 's6', styleId: 'hiphop', hallId: 'petah-tikva', teacherId: 't1', startsAt: at(2, 18), durationMin: 60, capacity: 12, bookedCount: 12, status: 'scheduled' },
];

export const mySubscriptions: Subscription[] = [
  {
    id: 'm1', studentId: 'dev-student', styleId: 'heels', hallId: 'bat-yam', lessonsTotal: 8, lessonsLeft: 3,
    purchasedAt: addDays(now, -20), activatedAt: addDays(now, -18), expiresAt: addDays(now, 13), status: 'active', frozenDays: 0,
  },
  {
    id: 'm2', studentId: 'dev-student', styleId: 'hiphop', hallId: 'petah-tikva', lessonsTotal: 4, lessonsLeft: 2,
    purchasedAt: addDays(now, -10), activatedAt: addDays(now, -9), expiresAt: addDays(now, 22), status: 'active', frozenDays: 0,
  },
];

export const myBookings = [{ sessionId: 's5' }];

export const heelsHistory: StyleHistoryItem[] = Array.from({ length: 5 }, (_, i) => ({
  startsAt: addHours(addDays(now, -2 * (i + 1)), 0),
  bookingStatus: 'booked',
  attendance: 'attended',
}));

export const nameOf = <T extends { id: string; name: string }>(list: T[], id: string) => list.find((x) => x.id === id)?.name ?? id;
