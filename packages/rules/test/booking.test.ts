import { describe, expect, it } from 'vitest';
import { activate, canBook, cancellationOutcome } from '../src';
import { d, session, sub } from './fixtures';

const sunday = d('2026-12-06T10:00:00Z');

describe('canBook', () => {
  it('books with a matching 8-lesson membership', () => {
    expect(canBook(session(), [sub()], sunday)).toEqual({ ok: true, subscriptionId: 'sub-1' });
  });

  it('is closed less than 2 hours before class', () => {
    expect(canBook(session(), [sub()], d('2026-12-08T15:30:00Z'))).toEqual({ ok: false, reason: 'booking_closed' });
    expect(canBook(session(), [sub()], d('2026-12-08T15:00:00Z')).ok).toBe(true);
  });

  it('blocks a full class', () => {
    expect(canBook(session({ bookedCount: 12 }), [sub()], sunday)).toEqual({ ok: false, reason: 'session_full' });
  });

  it('blocks a cancelled class', () => {
    expect(canBook(session({ status: 'cancelled' }), [sub()], sunday)).toEqual({ ok: false, reason: 'session_cancelled' });
  });

  it('blocks without a membership for the style', () => {
    expect(canBook(session(), [sub({ styleId: 'hiphop' })], sunday)).toEqual({ ok: false, reason: 'no_subscription' });
  });

  it('blocks a membership from the other hall', () => {
    expect(canBook(session(), [sub({ hallId: 'petah-tikva' })], sunday)).toEqual({ ok: false, reason: 'wrong_hall' });
  });

  it('blocks with 0 lessons left', () => {
    expect(canBook(session(), [sub({ lessonsLeft: 0 })], sunday)).toEqual({ ok: false, reason: 'no_credits' });
  });

  it('blocks an expired membership', () => {
    const expired = activate(sub(), d('2026-11-01T10:00:00Z'));
    expect(canBook(session(), [expired], sunday)).toEqual({ ok: false, reason: 'expired' });
  });

  it('picks the membership that expires first', () => {
    const a = activate(sub({ id: 'a' }), d('2026-12-02T10:00:00Z'));
    const b = activate(sub({ id: 'b' }), d('2026-11-20T10:00:00Z'));
    expect(canBook(session(), [a, b], sunday)).toEqual({ ok: true, subscriptionId: 'b' });
  });
});

describe('cancellationOutcome', () => {
  const start = d('2026-12-08T17:00:00Z');
  it('is on time 24h or more before class', () => {
    expect(cancellationOutcome(start, d('2026-12-07T17:00:00Z'))).toBe('cancelled_on_time');
  });
  it('is late less than 24h before class', () => {
    expect(cancellationOutcome(start, d('2026-12-07T17:01:00Z'))).toBe('cancelled_late');
  });
});
