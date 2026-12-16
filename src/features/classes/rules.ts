// Правила записи, отмены и бонуса — чистые функции (перенесены из packages/rules ветки skeleton).
// Числа берутся из общих правил студии (constants/studio-rules).
// ВАЖНО: на экране это только подсказка; окончательно правила должен проверять сервер (Supabase).
import { DEFAULT_RULES } from '@/constants/studio-rules';

export type RulesConfig = Pick<
  typeof DEFAULT_RULES,
  'membershipDays' | 'activationMaxDays' | 'cancelBeforeHours' | 'bookingClosesHours' | 'bonusStreak'
>;

export type SubscriptionStatus = 'pending_payment' | 'pending_activation' | 'active' | 'frozen' | 'expired';
export type Subscription = {
  id: string;
  styleId: string;
  hallId: string;
  lessonsTotal: number;
  lessonsLeft: number;
  purchasedAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
  status: SubscriptionStatus;
};
export type BookableClass = {
  id: string;
  styleId: string;
  hallId: string;
  startsAt: Date;
  capacity: number;
  bookedCount: number;
  status: 'scheduled' | 'cancelled';
};
export type Attendance = 'attended' | 'no_show' | 'unmarked';
export type StyleHistoryItem = {
  startsAt: Date;
  bookingStatus: 'booked' | 'cancelled_on_time' | 'cancelled_late';
  attendance: Attendance;
};
export type BookingError =
  | 'session_cancelled' | 'booking_closed' | 'session_full' | 'no_subscription' | 'wrong_hall' | 'no_credits' | 'expired';
export type BookingCheck = { ok: true; subscriptionId: string } | { ok: false; reason: BookingError };

const HOUR = 3_600_000;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 24 * HOUR);
export const hoursBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / HOUR;

// Статус на момент now с учётом автоактивации и окончания срока
export function effectiveStatus(sub: Subscription, now: Date, cfg: RulesConfig = DEFAULT_RULES): SubscriptionStatus {
  if (sub.status === 'pending_payment' || sub.status === 'frozen') return sub.status;
  const autoActivation = addDays(sub.purchasedAt, cfg.activationMaxDays);
  const expiresAt = sub.activatedAt ? sub.expiresAt : now >= autoActivation ? addDays(autoActivation, cfg.membershipDays) : null;
  if (!sub.activatedAt && now < autoActivation) return 'pending_activation';
  return expiresAt && now >= expiresAt ? 'expired' : 'active';
}

// Можно ли записаться. Берёт подходящий абонемент (тот же стиль и зал), который истекает раньше.
export function canBook(c: BookableClass, subs: Subscription[], now: Date, cfg: RulesConfig = DEFAULT_RULES): BookingCheck {
  if (c.status === 'cancelled') return { ok: false, reason: 'session_cancelled' };
  if (hoursBetween(now, c.startsAt) < cfg.bookingClosesHours) return { ok: false, reason: 'booking_closed' };
  if (c.bookedCount >= c.capacity) return { ok: false, reason: 'session_full' };

  const sameStyle = subs.filter((s) => s.styleId === c.styleId && s.status !== 'pending_payment');
  if (sameStyle.length === 0) return { ok: false, reason: 'no_subscription' };
  const sameHall = sameStyle.filter((s) => s.hallId === c.hallId);
  if (sameHall.length === 0) return { ok: false, reason: 'wrong_hall' };

  const usable = sameHall.filter((s) => {
    const st = effectiveStatus(s, now, cfg);
    if (st === 'expired' || st === 'frozen') return false;
    return !s.expiresAt || c.startsAt < s.expiresAt; // занятие должно пройти до конца срока
  });
  if (usable.length === 0) return { ok: false, reason: 'expired' };
  const withCredits = usable.filter((s) => s.lessonsLeft > 0);
  if (withCredits.length === 0) return { ok: false, reason: 'no_credits' };

  withCredits.sort((a, b) => (a.expiresAt?.getTime() ?? Infinity) - (b.expiresAt?.getTime() ?? Infinity));
  return { ok: true, subscriptionId: withCredits[0].id };
}

export const freeCancelDeadline = (startsAt: Date, cfg: RulesConfig = DEFAULT_RULES) =>
  new Date(startsAt.getTime() - cfg.cancelBeforeHours * HOUR);
export const bookingClosesAt = (startsAt: Date, cfg: RulesConfig = DEFAULT_RULES) =>
  new Date(startsAt.getTime() - cfg.bookingClosesHours * HOUR);

// Бонусная серия по ОДНОМУ стилю. Пришла: +1; «не пришла» и поздняя отмена ломают серию;
// не отмечено и отмена вовремя — не влияют.
export function computeBonus(history: StyleHistoryItem[], cfg: RulesConfig = DEFAULT_RULES) {
  const items = [...history].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  let streak = 0;
  let bonusesEarned = 0;
  for (const it of items) {
    if (it.bookingStatus === 'cancelled_on_time') continue;
    if (it.bookingStatus === 'cancelled_late' || it.attendance === 'no_show') {
      streak = 0;
    } else if (it.attendance === 'attended' && ++streak === cfg.bonusStreak) {
      bonusesEarned += 1;
      streak = 0;
    }
  }
  return { streak, bonusesEarned };
}
