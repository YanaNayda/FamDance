import { describe, expect, it } from 'vitest';
import { computeBonus, type Attendance, type BookingStatus, type StyleHistoryItem } from '../src';

const hist = (...items: Array<[Attendance, BookingStatus?]>): StyleHistoryItem[] =>
  items.map(([attendance, bookingStatus = 'booked'], i) => ({
    startsAt: new Date(Date.UTC(2026, 10, 1 + i * 2, 17)),
    attendance,
    bookingStatus,
  }));

const attended = (n: number) => Array.from({ length: n }, () => ['attended'] as [Attendance]);

describe('computeBonus', () => {
  it('gives one free lesson after 8 attended in a row', () => {
    expect(computeBonus(hist(...attended(8)))).toEqual({ streak: 0, bonusesEarned: 1 });
    expect(computeBonus(hist(...attended(5)))).toEqual({ streak: 5, bonusesEarned: 0 });
  });

  it('a no-show breaks the streak', () => {
    expect(computeBonus(hist(...attended(5), ['no_show'], ...attended(3)))).toEqual({ streak: 3, bonusesEarned: 0 });
  });

  it('a late cancel breaks the streak', () => {
    expect(computeBonus(hist(...attended(7), ['unmarked', 'cancelled_late'], ['attended']))).toEqual({
      streak: 1,
      bonusesEarned: 0,
    });
  });

  it('unmarked attendance and on-time cancel do not break the streak', () => {
    expect(
      computeBonus(hist(...attended(4), ['unmarked'], ['unmarked', 'cancelled_on_time'], ...attended(4))),
    ).toEqual({ streak: 0, bonusesEarned: 1 });
  });
});
