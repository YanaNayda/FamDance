import { DEFAULT_RULES, type RulesConfig } from './config';
import type { StyleHistoryItem } from './types';

export interface BonusState {
  /** Attended in a row since the last bonus or break (e.g. "5 of 8"). */
  streak: number;
  /** Bonus lessons earned over the whole history. */
  bonusesEarned: number;
}

/**
 * Bonus streak for ONE style (callers must not mix styles).
 * - attended: +1
 * - no_show / late cancel: streak breaks
 * - unmarked (teacher forgot) and on-time cancel: neutral (open question 3)
 * Every `bonusStreak` attended in a row → 1 free lesson, streak restarts.
 */
export function computeBonus(history: StyleHistoryItem[], cfg: RulesConfig = DEFAULT_RULES): BonusState {
  const items = [...history].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  let streak = 0;
  let bonusesEarned = 0;
  for (const it of items) {
    if (it.bookingStatus === 'cancelled_on_time') continue;
    if (it.bookingStatus === 'cancelled_late' || it.attendance === 'no_show') {
      streak = 0;
      continue;
    }
    if (it.attendance === 'attended') {
      streak += 1;
      if (streak === cfg.bonusStreak) {
        bonusesEarned += 1;
        streak = 0;
      }
    }
  }
  return { streak, bonusesEarned };
}
