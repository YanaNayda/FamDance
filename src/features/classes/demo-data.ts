// Тестовые данные для экранов ученицы и преподавателя (даты — относительно сегодняшнего дня).
// Залы, преподаватели и ученицы — те же, что в админке. Потом заменим на запросы к Supabase.
import { HALLS, STUDENTS, TEACHERS } from '@/features/admin/mock-data';

import { addDays, type BookableClass, type StyleHistoryItem, type Subscription } from './rules';

export type DemoClass = BookableClass & { teacherId: string; durationMin: number };

const now = new Date();
const at = (dayOffset: number, hour: number) => {
  const d = addDays(now, dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const base = { durationMin: 60, capacity: 12, status: 'scheduled' } as const;
export const CLASSES: DemoClass[] = [
  { ...base, id: 's1', styleId: 'Lady Dance', hallId: 'PT', teacherId: 'roman', startsAt: at(0, 19), bookedCount: 8 },
  { ...base, id: 's2', styleId: 'High Heels', hallId: 'BY', teacherId: 'natali', startsAt: at(0, 19), bookedCount: 5 },
  { ...base, id: 's3', styleId: 'High Heels', hallId: 'BY', teacherId: 'tanya', startsAt: at(0, 20), bookedCount: 0, status: 'cancelled' },
  { ...base, id: 's4', styleId: 'Girly Hip-Hop', hallId: 'PT', teacherId: 'natali', startsAt: at(0, 21), bookedCount: 6 },
  { ...base, id: 's5', styleId: 'High Heels', hallId: 'BY', teacherId: 'tanya', startsAt: at(1, 19), bookedCount: 11 },
  { ...base, id: 's6', styleId: 'Girly Hip-Hop', hallId: 'PT', teacherId: 'natali', startsAt: at(2, 18), bookedCount: 12 },
];

// Кто «вошёл», пока нет общего входа
export const DEMO_STUDENT = STUDENTS.find((x) => x.id === 'u1')!;
export const DEMO_TEACHER = TEACHERS.find((x) => x.id === 'natali')!;

export const MY_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 'm1', styleId: 'High Heels', hallId: 'BY', lessonsTotal: 8, lessonsLeft: 3, status: 'active',
    purchasedAt: addDays(now, -20), activatedAt: addDays(now, -18), expiresAt: addDays(now, 13),
  },
  {
    id: 'm2', styleId: 'Girly Hip-Hop', hallId: 'PT', lessonsTotal: 4, lessonsLeft: 2, status: 'active',
    purchasedAt: addDays(now, -10), activatedAt: addDays(now, -9), expiresAt: addDays(now, 22),
  },
];
export const MY_BOOKINGS = ['s5'];
export const HEELS_HISTORY: StyleHistoryItem[] = Array.from({ length: 5 }, (_, i) => ({
  startsAt: addDays(now, -2 * (i + 1)),
  bookingStatus: 'booked',
  attendance: 'attended',
}));

export const hallById = (id: string) => HALLS.find((h) => h.id === id)!;
export const teacherName = (id: string) => TEACHERS.find((x) => x.id === id)?.name ?? '';
