import { describe, expect, it } from 'vitest';
import {
  activate,
  applyFreeze,
  applyStudioCancellation,
  canFreeze,
  deactivate,
  effectiveStatus,
} from '../src';
import { d, sub } from './fixtures';

describe('activation', () => {
  it('activates on first booking and is valid for 31 days', () => {
    const s = activate(sub(), d('2026-12-06T10:00:00Z'));
    expect(s.status).toBe('active');
    expect(s.expiresAt).toEqual(d('2027-01-06T10:00:00Z'));
  });

  it('auto-activates on day 7 after purchase if never booked', () => {
    const s = sub({ purchasedAt: d('2026-12-01T10:00:00Z') });
    expect(effectiveStatus(s, d('2026-12-08T09:59:00Z'))).toBe('pending_activation');
    expect(effectiveStatus(s, d('2026-12-08T10:00:00Z'))).toBe('active');
    expect(effectiveStatus(s, d('2027-01-08T10:00:00Z'))).toBe('expired');
  });

  it('goes back to pending when the only booking is cancelled on time', () => {
    const s = deactivate(activate(sub(), d('2026-12-06T10:00:00Z')));
    expect(s.status).toBe('pending_activation');
    expect(s.expiresAt).toBeNull();
  });
});

describe('studio cancellation', () => {
  it('adds one lesson and extends validity by 7 days', () => {
    const s = applyStudioCancellation(activate(sub({ lessonsLeft: 3 }), d('2026-12-06T10:00:00Z')));
    expect(s.lessonsLeft).toBe(4);
    expect(s.expiresAt).toEqual(d('2027-01-13T10:00:00Z'));
  });
});

describe('freeze', () => {
  const now = d('2026-12-10T10:00:00Z');
  const four = activate(sub({ lessonsTotal: 4, lessonsLeft: 4 }), d('2026-12-06T10:00:00Z'));

  it('is only allowed for 4-lesson memberships', () => {
    const eight = activate(sub(), d('2026-12-06T10:00:00Z'));
    expect(canFreeze(eight, 5, now)).toEqual({ ok: false, reason: 'not_allowed_for_plan' });
    expect(canFreeze(four, 5, now)).toEqual({ ok: true });
  });

  it('allows up to 14 days per membership in total', () => {
    const frozen = applyFreeze(four, 10);
    expect(canFreeze(frozen, 4, now)).toEqual({ ok: true });
    expect(canFreeze(frozen, 5, now)).toEqual({ ok: false, reason: 'too_many_days' });
    expect(frozen.expiresAt).toEqual(d('2027-01-16T10:00:00Z'));
  });
});
