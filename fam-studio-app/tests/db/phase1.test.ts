// Phase 1 acceptance criteria (docs/plan.md, section 5), checked against the real database functions.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  PLAN_4_NEW,
  addSubscription,
  createSession,
  createStyleAndHall,
  createUser,
  rpcError,
  service,
  setClock,
  subStatus,
  type TestUser,
} from './helpers';

// Israel is UTC+2 in January; times are UTC.
const SUN_10 = '2027-01-03T08:00:00Z'; // Sunday 10:00 in Israel
const TUE_19 = '2027-01-05T17:00:00Z'; // Tuesday 19:00 in Israel
const dayAt = (isoDate: string, hourIL: number) => new Date(`${isoDate}T${String(hourIL - 2).padStart(2, '0')}:00:00Z`).toISOString();

let admin: TestUser;
let teacher: TestUser;

beforeAll(async () => {
  await setClock(SUN_10);
  admin = await createUser('admin');
  teacher = await createUser('teacher');
});
afterEach(async () => setClock(SUN_10));
afterAll(async () => setClock(null));

async function scenario(opts: { capacity?: number; plan?: string } = {}) {
  const { styleId, hallId } = await createStyleAndHall();
  const student = await createUser('student');
  const sessionId = await createSession({ styleId, hallId, teacherId: teacher.id, startsAt: TUE_19, capacity: opts.capacity });
  const subId = await addSubscription(admin, student.id, styleId, hallId, opts.plan);
  return { styleId, hallId, student, sessionId, subId };
}

describe('happy path: subscription -> booking -> attendance', () => {
  it('book Sunday for Tuesday, teacher marks attended, profile and journal update', async () => {
    const { student, sessionId, subId } = await scenario();

    const before = await subStatus(student.client, subId);
    expect(before).toMatchObject({ status: 'pending_activation', balance: 8 });

    const { data: bookingId, error } = await student.client.rpc('book_session', { p_session_id: sessionId });
    expect(error).toBeNull();

    const after = await subStatus(student.client, subId);
    expect(after).toMatchObject({ status: 'active', balance: 7, start_date: '2027-01-05', last_valid_date: '2027-02-04' });

    // The teacher sees the student on the roster with her balance.
    const { data: roster, error: rosterError } = await teacher.client.rpc('session_roster', { p_session_id: sessionId });
    expect(rosterError).toBeNull();
    expect(roster).toHaveLength(1);
    expect(roster[0]).toMatchObject({ student_id: student.id, status: 'booked', attendance: 'unmarked', balance: 7 });

    // Marking before the class day is refused; on the day it works.
    expect(await rpcError(teacher.client, 'mark_attendance', { p_booking_id: bookingId, p_mark: 'attended' })).toBe('ATTENDANCE:too_early');
    await setClock('2027-01-05T18:10:00Z');
    expect(await rpcError(teacher.client, 'mark_attendance', { p_booking_id: bookingId, p_mark: 'attended' })).toBeNull();

    // Attendance journal (the student's own bookings).
    const { data: journal } = await student.client.from('bookings').select('id, status, attendance, class_sessions(session_date)').eq('id', bookingId);
    expect(journal).toHaveLength(1);
    expect(journal![0]).toMatchObject({ status: 'booked', attendance: 'attended' });
  });
});

describe('cancellation', () => {
  it('24h or more before: lesson returns and the subscription is pending again', async () => {
    const { student, sessionId, subId } = await scenario();
    const { data: bookingId } = await student.client.rpc('book_session', { p_session_id: sessionId });
    await setClock('2027-01-04T17:00:00Z'); // exactly 24h before
    const { data: outcome, error } = await student.client.rpc('cancel_booking', { p_booking_id: bookingId });
    expect(error).toBeNull();
    expect(outcome).toBe('refund');
    expect(await subStatus(student.client, subId)).toMatchObject({ status: 'pending_activation', balance: 8 });
  });

  it('less than 24h before: late cancellation, lesson used, subscription stays active', async () => {
    const { student, sessionId, subId } = await scenario();
    const { data: bookingId } = await student.client.rpc('book_session', { p_session_id: sessionId });
    await setClock('2027-01-04T18:00:00Z'); // 23h before
    const { data: outcome } = await student.client.rpc('cancel_booking', { p_booking_id: bookingId });
    expect(outcome).toBe('late');
    expect(await subStatus(student.client, subId)).toMatchObject({ status: 'active', balance: 7, start_date: '2027-01-05' });
    const { data: b } = await student.client.from('bookings').select('status').eq('id', bookingId).single();
    expect(b!.status).toBe('late_cancelled');
  });

  it('after the class started: cancellation refused, unmarked class still counts as used', async () => {
    const { student, sessionId, subId } = await scenario();
    const { data: bookingId } = await student.client.rpc('book_session', { p_session_id: sessionId });
    await setClock('2027-01-05T19:00:00Z');
    expect(await rpcError(student.client, 'cancel_booking', { p_booking_id: bookingId })).toBe('CANCEL:not_allowed');
    expect(await subStatus(student.client, subId)).toMatchObject({ balance: 7 });
  });
});

describe('booking is blocked', () => {
  it('less than 2 hours before the class', async () => {
    const { student, sessionId } = await scenario();
    await setClock('2027-01-05T15:01:00Z'); // 1h59m before
    expect(await rpcError(student.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:registration_closed');
  });

  it('without a subscription for the style', async () => {
    const { styleId, hallId } = await createStyleAndHall();
    const student = await createUser('student');
    const sessionId = await createSession({ styleId, hallId, startsAt: TUE_19 });
    expect(await rpcError(student.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:no_subscription');
  });

  it('with a subscription for another hall', async () => {
    const { styleId, hallId } = await createStyleAndHall();
    const other = await createStyleAndHall();
    const student = await createUser('student');
    await addSubscription(admin, student.id, styleId, other.hallId);
    const sessionId = await createSession({ styleId, hallId, startsAt: TUE_19 });
    expect(await rpcError(student.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:wrong_hall');
  });

  it('with zero balance', async () => {
    const { styleId, hallId, student } = await scenario({ plan: PLAN_4_NEW });
    for (let d = 0; d < 4; d++) {
      const s = await createSession({ styleId, hallId, startsAt: dayAt(`2027-01-0${5 + d}`, 19) });
      expect(await rpcError(student.client, 'book_session', { p_session_id: s })).toBeNull();
    }
    const fifth = await createSession({ styleId, hallId, startsAt: dayAt('2027-01-12', 19) });
    expect(await rpcError(student.client, 'book_session', { p_session_id: fifth })).toBe('BOOKING:no_balance');
  });

  it('for a class after the subscription expires', async () => {
    const { styleId, hallId, student, sessionId } = await scenario();
    await student.client.rpc('book_session', { p_session_id: sessionId }); // starts 2027-01-05, valid to 2027-02-04
    const late = await createSession({ styleId, hallId, startsAt: dayAt('2027-02-05', 19) });
    expect(await rpcError(student.client, 'book_session', { p_session_id: late })).toBe('BOOKING:subscription_expired');
    const lastDay = await createSession({ styleId, hallId, startsAt: dayAt('2027-02-04', 19) });
    expect(await rpcError(student.client, 'book_session', { p_session_id: lastDay })).toBeNull();
  });

  it('when the class is full', async () => {
    const { styleId, hallId, sessionId } = await scenario({ capacity: 1 });
    const first = await createUser('student');
    await addSubscription(admin, first.id, styleId, hallId);
    expect(await rpcError(first.client, 'book_session', { p_session_id: sessionId })).toBeNull();
    const second = await createUser('student');
    await addSubscription(admin, second.id, styleId, hallId);
    expect(await rpcError(second.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:session_full');
  });

  it('twice for the same class, or without accepting the waiver', async () => {
    const { styleId, hallId, student, sessionId } = await scenario();
    expect(await rpcError(student.client, 'book_session', { p_session_id: sessionId })).toBeNull();
    expect(await rpcError(student.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:already_booked');

    const noWaiver = await createUser('student', { waiver: false });
    await addSubscription(admin, noWaiver.id, styleId, hallId);
    expect(await rpcError(noWaiver.client, 'book_session', { p_session_id: sessionId })).toBe('BOOKING:waiver_required');
  });
});

describe('activation without booking', () => {
  it('activates by itself 7 days after purchase', async () => {
    const { student, subId } = await scenario();
    await setClock('2027-01-09T10:00:00Z');
    expect(await subStatus(student.client, subId)).toMatchObject({ status: 'pending_activation', activation_deadline: '2027-01-10' });
    await setClock('2027-01-10T06:00:00Z');
    expect(await subStatus(student.client, subId)).toMatchObject({ status: 'active', start_date: '2027-01-10', last_valid_date: '2027-02-09' });
  });
});

describe('bonus lesson', () => {
  async function attendSeries(student: TestUser, styleId: string, hallId: string, dates: string[]) {
    const bookings: string[] = [];
    for (const d of dates) {
      const s = await createSession({ styleId, hallId, teacherId: teacher.id, startsAt: dayAt(d, 19) });
      const { data, error } = await student.client.rpc('book_session', { p_session_id: s });
      if (error) throw error;
      bookings.push(data as string);
    }
    await setClock('2027-01-20T10:00:00Z');
    for (const b of bookings) {
      expect(await rpcError(teacher.client, 'mark_attendance', { p_booking_id: b, p_mark: 'attended' })).toBeNull();
    }
    return bookings;
  }
  const days = (n: number, from = 4) => Array.from({ length: n }, (_, i) => `2027-01-${String(from + i).padStart(2, '0')}`);

  it('8 attended classes in a row of one style add one lesson', async () => {
    const { styleId, hallId, student, subId } = await scenario();
    const bookings = await attendSeries(student, styleId, hallId, days(8));
    expect(await subStatus(student.client, subId)).toMatchObject({ balance: 1 });

    // Changing the 3rd class to "absent" breaks the streak: the bonus is reversed.
    expect(await rpcError(teacher.client, 'mark_attendance', { p_booking_id: bookings[2], p_mark: 'absent' })).toBeNull();
    expect(await subStatus(student.client, subId)).toMatchObject({ balance: 0 });
  });

  it('4 + 4 classes in two different styles do not add a bonus', async () => {
    const a = await createStyleAndHall();
    const b = await createStyleAndHall();
    const student = await createUser('student');
    const subA = await addSubscription(admin, student.id, a.styleId, a.hallId, PLAN_4_NEW);
    const subB = await addSubscription(admin, student.id, b.styleId, b.hallId, PLAN_4_NEW);
    await attendSeries(student, a.styleId, a.hallId, days(4, 4));
    await setClock(SUN_10);
    await attendSeries(student, b.styleId, b.hallId, days(4, 8));
    expect(await subStatus(student.client, subA)).toMatchObject({ balance: 0 });
    expect(await subStatus(student.client, subB)).toMatchObject({ balance: 0 });
  });
});

describe('studio cancels a class', () => {
  it('booked students get the lesson back and 7 more days', async () => {
    const { student, sessionId, subId } = await scenario();
    await student.client.rpc('book_session', { p_session_id: sessionId });
    const { data: affected, error } = await admin.client.rpc('cancel_session', { p_session_id: sessionId, p_reason: 'teacher sick' });
    expect(error).toBeNull();
    expect(affected).toBe(1);
    // The cancelled class no longer activates the subscription; extension is kept for when it does.
    const s = await subStatus(student.client, subId);
    expect(s).toMatchObject({ balance: 8, status: 'pending_activation' });
    const { data: sub } = await service.from('subscriptions').select('extension_days').eq('id', subId).single();
    expect(sub!.extension_days).toBe(7);
  });
});

describe('permissions', () => {
  it('a student cannot see another student\'s data', async () => {
    const { student: a, subId, sessionId } = await scenario();
    await a.client.rpc('book_session', { p_session_id: sessionId });
    const b = await createUser('student');
    for (const table of ['subscriptions', 'subscription_status_v', 'bookings', 'credit_ledger']) {
      const { data } = await b.client.from(table).select('*').eq('student_id', a.id);
      expect(data, table).toEqual([]);
    }
    const { data: profiles } = await b.client.from('profiles').select('id').eq('id', a.id);
    expect(profiles).toEqual([]);
    expect(await rpcError(b.client, 'session_roster', { p_session_id: sessionId })).toBe('ROSTER:forbidden');
    expect((await subStatus(a.client, subId)).balance).toBe(7);
  });

  it('a teacher cannot change balances or do admin actions', async () => {
    const { student, subId, sessionId, styleId, hallId } = await scenario();
    expect(await rpcError(teacher.client, 'add_manual_subscription', {
      p_student_id: student.id, p_plan_type_id: PLAN_4_NEW, p_style_id: styleId, p_hall_id: hallId,
    })).toBe('ADMIN:forbidden');
    expect(await rpcError(teacher.client, 'cancel_session', { p_session_id: sessionId })).toBe('ADMIN:forbidden');
    expect(await rpcError(teacher.client, 'recompute_bonus', { p_student: student.id, p_style: styleId })).not.toBeNull();

    const { error: insertError } = await teacher.client.from('credit_ledger')
      .insert({ subscription_id: subId, student_id: student.id, delta: 5, kind: 'manual' });
    expect(insertError).not.toBeNull();
    await teacher.client.from('subscriptions').update({ extension_days: 100 }).eq('id', subId);
    const { data: sub } = await service.from('subscriptions').select('extension_days').eq('id', subId).single();
    expect(sub!.extension_days).toBe(0);
    expect((await subStatus(student.client, subId)).balance).toBe(8);
  });

  it('a student cannot mark attendance; a teacher only on her own classes', async () => {
    const { student, sessionId, styleId, hallId } = await scenario();
    const { data: bookingId } = await student.client.rpc('book_session', { p_session_id: sessionId });
    await setClock('2027-01-05T18:00:00Z');
    expect(await rpcError(student.client, 'mark_attendance', { p_booking_id: bookingId, p_mark: 'attended' })).toBe('ATTENDANCE:forbidden');
    const otherTeacher = await createUser('teacher');
    expect(await rpcError(otherTeacher.client, 'mark_attendance', { p_booking_id: bookingId, p_mark: 'attended' })).toBe('ATTENDANCE:forbidden');
    expect(await rpcError(otherTeacher.client, 'session_roster', { p_session_id: sessionId })).toBe('ROSTER:forbidden');
    void styleId; void hallId;
  });

  it('signed-out visitors read nothing', async () => {
    const { createClient } = await import('@supabase/supabase-js');
    // @ts-expect-error plain JS helper
    const { localSupabaseEnv } = await import('../../scripts/local-env.mjs');
    const env = localSupabaseEnv();
    const anon = createClient(env.url, env.anonKey, { auth: { persistSession: false } });
    for (const table of ['schedule_v', 'class_sessions', 'profiles', 'subscriptions']) {
      const { data } = await anon.from(table).select('*').limit(1);
      expect(data ?? [], table).toEqual([]);
    }
  });
});

describe('schedule generation', () => {
  it('a weekly template produces sessions for the coming month, without duplicates', async () => {
    const { styleId, hallId } = await createStyleAndHall();
    const { data: tpl, error } = await admin.client.from('class_templates')
      .insert({ style_id: styleId, hall_id: hallId, teacher_id: teacher.id, weekday: 2, start_time: '19:00', valid_from: '2027-01-01' })
      .select().single();
    expect(error).toBeNull();
    const { data: sessions } = await service.from('class_sessions').select('session_date, starts_at').eq('template_id', tpl!.id).order('starts_at');
    // Tuesdays from 2027-01-03 to 2027-02-03: Jan 5, 12, 19, 26 and Feb 2.
    expect(sessions!.map((s) => s.session_date)).toEqual(['2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26', '2027-02-02']);
    expect(new Date(sessions![0].starts_at).toISOString()).toBe(TUE_19.replace('Z', '.000Z'));
    await admin.client.from('class_templates').update({ capacity: 10 }).eq('id', tpl!.id);
    const { count } = await service.from('class_sessions').select('*', { count: 'exact', head: true }).eq('template_id', tpl!.id);
    expect(count).toBe(5);
  });
});
