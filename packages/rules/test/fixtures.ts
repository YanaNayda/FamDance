import type { ClassSession, Subscription } from '../src';

export const d = (iso: string) => new Date(iso);

export function sub(over: Partial<Subscription> = {}): Subscription {
  return {
    id: 'sub-1',
    studentId: 'stu-1',
    styleId: 'heels',
    hallId: 'bat-yam',
    lessonsTotal: 8,
    lessonsLeft: 8,
    purchasedAt: d('2026-12-01T10:00:00Z'),
    activatedAt: null,
    expiresAt: null,
    status: 'pending_activation',
    frozenDays: 0,
    ...over,
  };
}

export function session(over: Partial<ClassSession> = {}): ClassSession {
  return {
    id: 'ses-1',
    styleId: 'heels',
    hallId: 'bat-yam',
    startsAt: d('2026-12-08T17:00:00Z'), // Tuesday
    capacity: 12,
    bookedCount: 3,
    status: 'scheduled',
    ...over,
  };
}
