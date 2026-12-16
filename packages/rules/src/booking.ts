import { DEFAULT_RULES, type RulesConfig } from './config';
import { effectiveStatus } from './subscription';
import { hoursBetween } from './time';
import type { ClassSession, Subscription } from './types';

export type BookingError =
  | 'session_cancelled'
  | 'booking_closed'
  | 'session_full'
  | 'no_subscription'
  | 'wrong_hall'
  | 'no_credits'
  | 'expired';

export type BookingCheck = { ok: true; subscriptionId: string } | { ok: false; reason: BookingError };

/**
 * Can the student book `session` at `now` with one of `subs`?
 * Picks the matching membership (same style + hall) that expires first.
 * The error is the most helpful one to show the student.
 */
export function canBook(
  session: ClassSession,
  subs: Subscription[],
  now: Date,
  cfg: RulesConfig = DEFAULT_RULES,
): BookingCheck {
  if (session.status === 'cancelled') return { ok: false, reason: 'session_cancelled' };
  if (hoursBetween(now, session.startsAt) < cfg.bookingCutoffHours) return { ok: false, reason: 'booking_closed' };
  if (session.bookedCount >= session.capacity) return { ok: false, reason: 'session_full' };

  const sameStyle = subs.filter((s) => s.styleId === session.styleId && s.status !== 'pending_payment');
  if (sameStyle.length === 0) return { ok: false, reason: 'no_subscription' };
  const sameHall = sameStyle.filter((s) => s.hallId === session.hallId);
  if (sameHall.length === 0) return { ok: false, reason: 'wrong_hall' };

  const usable = sameHall.filter((s) => {
    const st = effectiveStatus(s, now, cfg);
    if (st === 'expired' || st === 'frozen') return false;
    // Class must take place before the membership expires.
    return !s.expiresAt || session.startsAt < s.expiresAt;
  });
  if (usable.length === 0) return { ok: false, reason: 'expired' };
  const withCredits = usable.filter((s) => s.lessonsLeft > 0);
  if (withCredits.length === 0) return { ok: false, reason: 'no_credits' };

  withCredits.sort((a, b) => (a.expiresAt?.getTime() ?? Infinity) - (b.expiresAt?.getTime() ?? Infinity));
  return { ok: true, subscriptionId: withCredits[0].id };
}

/** On time = lesson goes back to the balance. Late = lesson is used. */
export function cancellationOutcome(
  sessionStartsAt: Date,
  now: Date,
  cfg: RulesConfig = DEFAULT_RULES,
): 'cancelled_on_time' | 'cancelled_late' {
  return hoursBetween(now, sessionStartsAt) >= cfg.cancelWindowHours ? 'cancelled_on_time' : 'cancelled_late';
}

/** Last moment for a free cancellation (shown as "Free cancel until …"). */
export function freeCancelDeadline(sessionStartsAt: Date, cfg: RulesConfig = DEFAULT_RULES): Date {
  return new Date(sessionStartsAt.getTime() - cfg.cancelWindowHours * 3600_000);
}

/** When registration closes (shown as "Closes in …"). */
export function bookingClosesAt(sessionStartsAt: Date, cfg: RulesConfig = DEFAULT_RULES): Date {
  return new Date(sessionStartsAt.getTime() - cfg.bookingCutoffHours * 3600_000);
}
