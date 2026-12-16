/**
 * Studio rules. Every value is configurable (spec §3 "open questions" are
 * implemented as settings with a default) so the admin can change them later.
 */
export interface RulesConfig {
  /** Membership validity after activation, in calendar days. */
  validityDays: number;
  /** A membership auto-activates this many days after purchase if unused. */
  activationDeadlineDays: number;
  /** Cancel at least this many hours before class to get the lesson back. */
  cancelWindowHours: number;
  /** Booking closes this many hours before class starts. */
  bookingCutoffHours: number;
  /** Attended lessons in a row (same style) needed for one free lesson. */
  bonusStreak: number;
  /** Days added to validity when the studio cancels a class (open question 4). */
  studioCancelExtensionDays: number;
  /** Max total freeze days per membership (open question 5). */
  freezeMaxDays: number;
  /** Only memberships with this many lessons can be frozen. */
  freezeAllowedForLessons: number[];
}

export const DEFAULT_RULES: RulesConfig = {
  validityDays: 31,
  activationDeadlineDays: 7,
  cancelWindowHours: 24,
  bookingCutoffHours: 2,
  bonusStreak: 8,
  studioCancelExtensionDays: 7,
  freezeMaxDays: 14,
  freezeAllowedForLessons: [4],
};
