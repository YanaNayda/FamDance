/**
 * FAM studio subscription & booking rules.
 *
 * This module is the readable, unit-tested statement of the rules (docs/spec.md).
 * The database functions in supabase/migrations enforce the same rules on the server;
 * the app uses this module to explain them to the user (e.g. "free cancellation until ...").
 * Any change here must be mirrored in SQL; tests/db covers the SQL side with the same scenarios.
 */

export * from './validation';

export const STUDIO_TZ = 'Asia/Jerusalem';
export const VALIDITY_DAYS = 31;
export const ACTIVATION_DEADLINE_DAYS = 7;
export const FREE_CANCEL_HOURS = 24;
export const REGISTRATION_CLOSES_HOURS = 2;
export const BONUS_STREAK = 8;
export const STUDIO_CANCEL_EXTENSION_DAYS = 7;

const HOUR = 3_600_000;

/** Calendar date (YYYY-MM-DD) of an instant in the studio's time zone. */
export function localDate(instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: STUDIO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
  return parts; // en-CA formats as YYYY-MM-DD
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const minDate = (a: string, b: string) => (a < b ? a : b);

// ---------------------------------------------------------------- subscriptions

export type BookingStatus = 'booked' | 'cancelled' | 'late_cancelled' | 'studio_cancelled';
export type Attendance = 'unmarked' | 'attended' | 'absent';

export interface SubscriptionFacts {
  id: string;
  styleId: string;
  hallId: string;
  purchasedAt: Date;
  /** Sum of the credit ledger for this subscription. */
  balance: number;
  extensionDays: number;
  /** Local dates of sessions booked on this subscription that still count (booked or late-cancelled). */
  countedClassDates: string[];
}

export type SubscriptionStatus = 'pending_activation' | 'active' | 'expired';

export interface SubscriptionState {
  status: SubscriptionStatus;
  /** First day of validity; null while pending. */
  startDate: string | null;
  /** Last valid day (inclusive); null while pending. */
  lastValidDate: string | null;
  /** While pending: the day it activates on its own if nothing is booked. */
  activationDeadline: string;
  balance: number;
}

/**
 * Validity starts on the first class actually used (a booking that was not cancelled in time),
 * but no later than 7 days after purchase. It lasts 31 calendar days, plus any extensions.
 */
export function subscriptionState(sub: SubscriptionFacts, now: Date): SubscriptionState {
  const today = localDate(now);
  const activationDeadline = addDays(localDate(sub.purchasedAt), ACTIVATION_DEADLINE_DAYS);
  const firstClass = [...sub.countedClassDates].sort()[0] ?? null;

  let startDate: string | null = null;
  if (firstClass) startDate = minDate(firstClass, activationDeadline);
  else if (today >= activationDeadline) startDate = activationDeadline;

  if (!startDate) {
    return { status: 'pending_activation', startDate: null, lastValidDate: null, activationDeadline, balance: sub.balance };
  }
  const lastValidDate = addDays(startDate, VALIDITY_DAYS - 1 + sub.extensionDays);
  return {
    status: today > lastValidDate ? 'expired' : 'active',
    startDate,
    lastValidDate,
    activationDeadline,
    balance: sub.balance,
  };
}

/** Would a class on `classDate` fall inside this subscription's validity if booked now? */
export function coversDate(sub: SubscriptionFacts, classDate: string, now: Date): boolean {
  const s = subscriptionState({ ...sub, countedClassDates: [...sub.countedClassDates, classDate] }, now);
  return s.startDate !== null && s.lastValidDate !== null && classDate >= s.startDate && classDate <= s.lastValidDate;
}

// ---------------------------------------------------------------- booking

export interface SessionFacts {
  id: string;
  styleId: string;
  hallId: string;
  startsAt: Date;
  status: 'scheduled' | 'cancelled';
  capacity: number;
  bookedCount: number;
}

export type BookingRefusal =
  | 'session_cancelled'
  | 'already_booked'
  | 'registration_closed'
  | 'waiver_required'
  | 'session_full'
  | 'no_subscription'
  | 'wrong_hall'
  | 'subscription_expired'
  | 'no_balance';

export type BookingDecision = { ok: true; subscriptionId: string } | { ok: false; reason: BookingRefusal };

export interface BookingInput {
  now: Date;
  session: SessionFacts;
  alreadyBooked: boolean;
  waiverAccepted: boolean;
  subscriptions: SubscriptionFacts[];
}

export function decideBooking({ now, session, alreadyBooked, waiverAccepted, subscriptions }: BookingInput): BookingDecision {
  if (session.status === 'cancelled') return { ok: false, reason: 'session_cancelled' };
  if (alreadyBooked) return { ok: false, reason: 'already_booked' };
  if (session.startsAt.getTime() - now.getTime() < REGISTRATION_CLOSES_HOURS * HOUR) {
    return { ok: false, reason: 'registration_closed' };
  }
  if (!waiverAccepted) return { ok: false, reason: 'waiver_required' };
  if (session.bookedCount >= session.capacity) return { ok: false, reason: 'session_full' };

  const sameStyle = subscriptions.filter((s) => s.styleId === session.styleId);
  if (sameStyle.length === 0) return { ok: false, reason: 'no_subscription' };
  const sameHall = sameStyle.filter((s) => s.hallId === session.hallId);
  if (sameHall.length === 0) return { ok: false, reason: 'wrong_hall' };

  const classDate = localDate(session.startsAt);
  const valid = sameHall.filter((s) => coversDate(s, classDate, now));
  if (valid.length === 0) return { ok: false, reason: 'subscription_expired' };
  const withBalance = valid.filter((s) => s.balance > 0);
  if (withBalance.length === 0) return { ok: false, reason: 'no_balance' };

  // Use the subscription that runs out first (oldest purchase on a tie).
  const pick = [...withBalance].sort((a, b) => {
    const la = subscriptionState({ ...a, countedClassDates: [...a.countedClassDates, classDate] }, now).lastValidDate!;
    const lb = subscriptionState({ ...b, countedClassDates: [...b.countedClassDates, classDate] }, now).lastValidDate!;
    return la === lb ? a.purchasedAt.getTime() - b.purchasedAt.getTime() : la < lb ? -1 : 1;
  })[0];
  return { ok: true, subscriptionId: pick.id };
}

// ---------------------------------------------------------------- cancellation

export type CancelOutcome = 'refund' | 'late' | 'not_allowed';

/** 24h or more before the class: the lesson returns. Later: it is used. After the start: not possible. */
export function decideCancel(now: Date, startsAt: Date): CancelOutcome {
  const diff = startsAt.getTime() - now.getTime();
  if (diff <= 0) return 'not_allowed';
  return diff >= FREE_CANCEL_HOURS * HOUR ? 'refund' : 'late';
}

export function freeCancelUntil(startsAt: Date): Date {
  return new Date(startsAt.getTime() - FREE_CANCEL_HOURS * HOUR);
}

// ---------------------------------------------------------------- bonus

export interface StreakEntry {
  bookingId: string;
  status: BookingStatus;
  attendance: Attendance;
}

/**
 * 8 attended classes in a row of ONE style earn one free lesson.
 * Input: one student's bookings of one style, in class order.
 * A late cancellation or a marked absence resets the streak; unmarked and
 * in-time / studio cancellations neither count nor break it.
 * Returns the bookings that completed a streak (one bonus each).
 */
export function bonusAwards(entries: StreakEntry[]): string[] {
  const awards: string[] = [];
  let count = 0;
  for (const e of entries) {
    if (e.status === 'late_cancelled' || (e.status === 'booked' && e.attendance === 'absent')) {
      count = 0;
    } else if (e.status === 'booked' && e.attendance === 'attended') {
      count += 1;
      if (count === BONUS_STREAK) {
        awards.push(e.bookingId);
        count = 0;
      }
    }
  }
  return awards;
}
