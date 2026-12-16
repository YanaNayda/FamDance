import { DEFAULT_RULES, type RulesConfig } from './config';
import { addDays } from './time';
import type { Subscription, SubscriptionStatus } from './types';

/** The day a never-used membership is activated automatically. */
export function autoActivationDate(sub: Pick<Subscription, 'purchasedAt'>, cfg: RulesConfig = DEFAULT_RULES): Date {
  return addDays(sub.purchasedAt, cfg.activationDeadlineDays);
}

/** Activate a membership at `at` (first non-cancelled booking, or the auto-activation day). */
export function activate(sub: Subscription, at: Date, cfg: RulesConfig = DEFAULT_RULES): Subscription {
  if (sub.activatedAt) return sub;
  return { ...sub, status: 'active', activatedAt: at, expiresAt: addDays(at, cfg.validityDays) };
}

/** Undo activation when the only booking was cancelled on time (spec phase 1 acceptance). */
export function deactivate(sub: Subscription): Subscription {
  return { ...sub, status: 'pending_activation', activatedAt: null, expiresAt: null };
}

/** Status at time `now`, taking auto-activation and expiry into account. */
export function effectiveStatus(sub: Subscription, now: Date, cfg: RulesConfig = DEFAULT_RULES): SubscriptionStatus {
  if (sub.status === 'pending_payment' || sub.status === 'frozen') return sub.status;
  let s = sub;
  if (!s.activatedAt && now >= autoActivationDate(s, cfg)) s = activate(s, autoActivationDate(s, cfg), cfg);
  if (!s.activatedAt) return 'pending_activation';
  if (s.expiresAt && now >= s.expiresAt) return 'expired';
  return 'active';
}

/** Studio cancelled a class the student was booked into: +1 lesson and longer validity. */
export function applyStudioCancellation(sub: Subscription, cfg: RulesConfig = DEFAULT_RULES): Subscription {
  return {
    ...sub,
    lessonsLeft: sub.lessonsLeft + 1,
    expiresAt: sub.expiresAt ? addDays(sub.expiresAt, cfg.studioCancelExtensionDays) : null,
  };
}

export type FreezeError = 'not_allowed_for_plan' | 'too_many_days' | 'not_active';

export function canFreeze(
  sub: Subscription,
  days: number,
  now: Date,
  cfg: RulesConfig = DEFAULT_RULES,
): { ok: true } | { ok: false; reason: FreezeError } {
  if (!cfg.freezeAllowedForLessons.includes(sub.lessonsTotal)) return { ok: false, reason: 'not_allowed_for_plan' };
  if (effectiveStatus(sub, now, cfg) !== 'active') return { ok: false, reason: 'not_active' };
  if (days <= 0 || sub.frozenDays + days > cfg.freezeMaxDays) return { ok: false, reason: 'too_many_days' };
  return { ok: true };
}

/** Freeze extends validity by the frozen days. */
export function applyFreeze(sub: Subscription, days: number): Subscription {
  return {
    ...sub,
    frozenDays: sub.frozenDays + days,
    expiresAt: sub.expiresAt ? addDays(sub.expiresAt, days) : null,
  };
}
