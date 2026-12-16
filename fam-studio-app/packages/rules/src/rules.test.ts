import { describe, expect, it } from 'vitest';
import {
  bonusAwards,
  decideBooking,
  decideCancel,
  localDate,
  subscriptionState,
  type SessionFacts,
  type StreakEntry,
  type SubscriptionFacts,
} from './index';

// Israel is UTC+2 in January. All times below are written in UTC.
const SUN_10_IL = new Date('2027-01-03T08:00:00Z');
const TUE_19_IL = new Date('2027-01-05T17:00:00Z');

const sub = (over: Partial<SubscriptionFacts> = {}): SubscriptionFacts => ({
  id: 'sub1',
  styleId: 'heels',
  hallId: 'bat-yam',
  purchasedAt: SUN_10_IL,
  balance: 8,
  extensionDays: 0,
  countedClassDates: [],
  ...over,
});

const session = (over: Partial<SessionFacts> = {}): SessionFacts => ({
  id: 's1',
  styleId: 'heels',
  hallId: 'bat-yam',
  startsAt: TUE_19_IL,
  status: 'scheduled',
  capacity: 12,
  bookedCount: 0,
  ...over,
});

const hours = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000);

describe('time zone', () => {
  it('uses the Israeli calendar date', () => {
    expect(localDate(new Date('2027-01-04T23:30:00Z'))).toBe('2027-01-05'); // 01:30 in Israel
  });
});

describe('happy path: 8-lesson subscription, book Sunday for Tuesday', () => {
  it('books on the matching subscription', () => {
    const d = decideBooking({ now: SUN_10_IL, session: session(), alreadyBooked: false, waiverAccepted: true, subscriptions: [sub()] });
    expect(d).toEqual({ ok: true, subscriptionId: 'sub1' });
  });

  it('after booking: 7 left, active from the class date for 31 calendar days', () => {
    const s = subscriptionState(sub({ balance: 7, countedClassDates: ['2027-01-05'] }), SUN_10_IL);
    expect(s).toMatchObject({ status: 'active', startDate: '2027-01-05', lastValidDate: '2027-02-04', balance: 7 });
  });
});

describe('activation', () => {
  it('is pending with no booking before day 7', () => {
    const s = subscriptionState(sub(), hours(SUN_10_IL, 24 * 6));
    expect(s.status).toBe('pending_activation');
    expect(s.activationDeadline).toBe('2027-01-10');
  });

  it('activates by itself on day 7 when nothing was booked', () => {
    const s = subscriptionState(sub(), new Date('2027-01-10T06:00:00Z'));
    expect(s).toMatchObject({ status: 'active', startDate: '2027-01-10', lastValidDate: '2027-02-09' });
  });

  it('starts on day 7 at the latest even if the first class is later', () => {
    const s = subscriptionState(sub({ countedClassDates: ['2027-01-20'] }), SUN_10_IL);
    expect(s.startDate).toBe('2027-01-10');
  });

  it('returns to pending when the only booking was cancelled in time (no counted dates)', () => {
    expect(subscriptionState(sub({ countedClassDates: [] }), SUN_10_IL).status).toBe('pending_activation');
  });

  it('extends validity by studio-cancellation days', () => {
    const s = subscriptionState(sub({ countedClassDates: ['2027-01-05'], extensionDays: 7 }), SUN_10_IL);
    expect(s.lastValidDate).toBe('2027-02-11');
  });

  it('is expired after the last valid day', () => {
    const s = subscriptionState(sub({ countedClassDates: ['2027-01-05'] }), new Date('2027-02-05T10:00:00Z'));
    expect(s.status).toBe('expired');
  });
});

describe('cancellation', () => {
  it('24h or more before: lesson returns', () => {
    expect(decideCancel(hours(TUE_19_IL, -24), TUE_19_IL)).toBe('refund');
    expect(decideCancel(SUN_10_IL, TUE_19_IL)).toBe('refund');
  });
  it('less than 24h before: late, lesson used', () => {
    expect(decideCancel(hours(TUE_19_IL, -23.9), TUE_19_IL)).toBe('late');
  });
  it('after the class started: not allowed', () => {
    expect(decideCancel(TUE_19_IL, TUE_19_IL)).toBe('not_allowed');
  });
});

describe('booking refusals', () => {
  const base = { now: SUN_10_IL, alreadyBooked: false, waiverAccepted: true };

  it('registration closes 2 hours before the class', () => {
    const d = decideBooking({ ...base, now: hours(TUE_19_IL, -1.99), session: session(), subscriptions: [sub()] });
    expect(d).toEqual({ ok: false, reason: 'registration_closed' });
    const ok = decideBooking({ ...base, now: hours(TUE_19_IL, -2), session: session(), subscriptions: [sub()] });
    expect(ok.ok).toBe(true);
  });

  it('no subscription for the style', () => {
    expect(decideBooking({ ...base, session: session(), subscriptions: [sub({ styleId: 'jazz' })] })).toEqual({ ok: false, reason: 'no_subscription' });
  });

  it('subscription for another hall', () => {
    expect(decideBooking({ ...base, session: session(), subscriptions: [sub({ hallId: 'petah-tikva' })] })).toEqual({ ok: false, reason: 'wrong_hall' });
  });

  it('zero balance', () => {
    expect(decideBooking({ ...base, session: session(), subscriptions: [sub({ balance: 0 })] })).toEqual({ ok: false, reason: 'no_balance' });
  });

  it('class after the last valid day', () => {
    const late = session({ startsAt: new Date('2027-02-05T17:00:00Z') });
    const d = decideBooking({ ...base, session: late, subscriptions: [sub({ countedClassDates: ['2027-01-05'] })] });
    expect(d).toEqual({ ok: false, reason: 'subscription_expired' });
  });

  it('full class', () => {
    expect(decideBooking({ ...base, session: session({ capacity: 3, bookedCount: 3 }), subscriptions: [sub()] })).toEqual({ ok: false, reason: 'session_full' });
  });

  it('waiver not accepted', () => {
    expect(decideBooking({ ...base, waiverAccepted: false, session: session(), subscriptions: [sub()] })).toEqual({ ok: false, reason: 'waiver_required' });
  });

  it('cancelled class and double booking', () => {
    expect(decideBooking({ ...base, session: session({ status: 'cancelled' }), subscriptions: [sub()] })).toEqual({ ok: false, reason: 'session_cancelled' });
    expect(decideBooking({ ...base, alreadyBooked: true, session: session(), subscriptions: [sub()] })).toEqual({ ok: false, reason: 'already_booked' });
  });

  it('uses the subscription that runs out first', () => {
    const older = sub({ id: 'old', countedClassDates: ['2027-01-04'], balance: 2 });
    const newer = sub({ id: 'new', purchasedAt: hours(SUN_10_IL, 1) });
    const d = decideBooking({ ...base, session: session(), subscriptions: [newer, older] });
    expect(d).toEqual({ ok: true, subscriptionId: 'old' });
  });
});

describe('bonus: 8 in a row of one style', () => {
  const attended = (n: number, prefix = 'b'): StreakEntry[] =>
    Array.from({ length: n }, (_, i) => ({ bookingId: `${prefix}${i + 1}`, status: 'booked', attendance: 'attended' }));

  it('the 8th attended class earns one bonus', () => {
    expect(bonusAwards(attended(7))).toEqual([]);
    expect(bonusAwards(attended(8))).toEqual(['b8']);
    expect(bonusAwards(attended(16))).toEqual(['b8', 'b16']);
  });

  it('a marked absence resets the streak', () => {
    const e = [...attended(5, 'a'), { bookingId: 'x', status: 'booked', attendance: 'absent' } as StreakEntry, ...attended(7, 'c')];
    expect(bonusAwards(e)).toEqual([]);
  });

  it('a late cancellation resets the streak', () => {
    const e = [...attended(4, 'a'), { bookingId: 'x', status: 'late_cancelled', attendance: 'unmarked' } as StreakEntry, ...attended(8, 'c')];
    expect(bonusAwards(e)).toEqual(['c8']);
  });

  it('unmarked, in-time and studio cancellations neither count nor break', () => {
    const e: StreakEntry[] = [
      ...attended(4, 'a'),
      { bookingId: 'u', status: 'booked', attendance: 'unmarked' },
      { bookingId: 'c', status: 'cancelled', attendance: 'unmarked' },
      { bookingId: 's', status: 'studio_cancelled', attendance: 'unmarked' },
      ...attended(4, 'z'),
    ];
    expect(bonusAwards(e)).toEqual(['z4']);
  });

  it('two styles are not added together (caller passes one style at a time)', () => {
    expect(bonusAwards(attended(5, 'heels'))).toEqual([]);
    expect(bonusAwards(attended(5, 'jazz'))).toEqual([]);
  });
});
