// 100 students booking a week of classes at the same time, through book_session (the rules in docs/spec.md).
// Checks: no class goes over capacity, no double booking, balances match the ledger, refusals are the right ones.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addSubscription, createSession, createStyleAndHall, createUser, service, setClock, type TestUser } from './helpers';

const STUDENTS = 100;
const SESSIONS = 10; // like the studio today: about 10 groups
const CAPACITY = 12;
const PARALLEL = 25; // requests in flight at once

const SUN_10 = '2027-01-03T08:00:00Z';
const classAt = (i: number) => new Date(Date.UTC(2027, 0, 4 + Math.floor(i / 2), i % 2 ? 18 : 16)).toISOString(); // Mon-Fri, 18:00 / 20:00 IL

let admin: TestUser;
let teacher: TestUser;
let styleId: string;
let hallId: string;
let sessions: string[] = [];
let students: TestUser[] = [];
const subs = new Map<string, string>(); // student id -> subscription id

async function inBatches<T>(items: T[], fn: (item: T) => Promise<unknown>) {
  const out: unknown[] = [];
  for (let i = 0; i < items.length; i += PARALLEL) out.push(...(await Promise.all(items.slice(i, i + PARALLEL).map(fn))));
  return out;
}

beforeAll(async () => {
  await setClock(SUN_10);
  admin = await createUser('admin');
  teacher = await createUser('teacher');
  ({ styleId, hallId } = await createStyleAndHall());
  for (let i = 0; i < SESSIONS; i++) sessions.push(await createSession({ styleId, hallId, teacherId: teacher.id, startsAt: classAt(i), capacity: CAPACITY }));

  students = (await inBatches(Array.from({ length: STUDENTS }, (_, i) => i), (i) => createUser('student', { name: `Load${i}` }))) as TestUser[];
  await inBatches(students, async (s) => subs.set(s.id, await addSubscription(admin, s.id, styleId, hallId)));
}, 300_000);

afterAll(async () => setClock(null));

describe(`${STUDENTS} students, ${SESSIONS} classes of ${CAPACITY}`, () => {
  it('everyone tries to book every class at once: capacity, balances and ledger stay correct', async () => {
    // Each student asks for every class, in a different order, all interleaved.
    const attempts = students.flatMap((s, i) => sessions.map((_, j) => ({ s, sessionId: sessions[(i + j) % SESSIONS] })));
    const started = performance.now();
    const results = (await inBatches(attempts, async ({ s, sessionId }) => {
      const t0 = performance.now();
      const { error } = await s.client.rpc('book_session', { p_session_id: sessionId });
      return { ok: !error, reason: error?.message ?? null, ms: performance.now() - t0 };
    })) as { ok: boolean; reason: string | null; ms: number }[];
    const totalMs = performance.now() - started;

    const ok = results.filter((r) => r.ok).length;
    const reasons = new Set(results.filter((r) => !r.ok).map((r) => r.reason));
    const sorted = results.map((r) => r.ms).sort((a, b) => a - b);
    console.log(
      `${attempts.length} booking attempts in ${(totalMs / 1000).toFixed(1)}s: ${ok} booked, refused: ${[...reasons].join(', ')}; ` +
        `p50 ${sorted[Math.floor(sorted.length * 0.5)].toFixed(0)}ms, p95 ${sorted[Math.floor(sorted.length * 0.95)].toFixed(0)}ms`,
    );

    // Demand (100 x 10) is far above supply (10 x 12): every class fills exactly, never more.
    expect(ok).toBe(SESSIONS * CAPACITY);
    expect([...reasons].every((r) => r === 'BOOKING:session_full' || r === 'BOOKING:no_balance')).toBe(true);

    const { data: bookings } = await service.from('bookings').select('session_id, student_id, subscription_id, status').in('session_id', sessions);
    for (const id of sessions) {
      expect(bookings!.filter((b) => b.session_id === id && b.status === 'booked').length, `class ${id}`).toBe(CAPACITY);
    }
    // No one is booked twice into the same class.
    const pairs = new Set(bookings!.map((b) => `${b.session_id}/${b.student_id}`));
    expect(pairs.size).toBe(bookings!.length);

    // Balance = 8 - own bookings, never below zero, and equals the ledger sum.
    const { data: status } = await service.from('subscription_status_v').select('id, student_id, balance').in('id', [...subs.values()]);
    const { data: ledger } = await service.from('credit_ledger').select('subscription_id, delta').in('subscription_id', [...subs.values()]);
    for (const row of status!) {
      const mine = bookings!.filter((b) => b.student_id === row.student_id).length;
      expect(mine).toBeLessThanOrEqual(8);
      expect(row.balance).toBe(8 - mine);
      expect(row.balance).toBe(ledger!.filter((l) => l.subscription_id === row.id).reduce((a, l) => a + l.delta, 0));
    }
  }, 600_000);

  it('20 students race for the last spot: exactly one gets it', async () => {
    const last = await createSession({ styleId, hallId, teacherId: teacher.id, startsAt: '2027-01-10T16:00:00Z', capacity: 1 });
    // Students who still have lessons left.
    const { data: withBalance } = await service.from('subscription_status_v').select('student_id').in('id', [...subs.values()]).gt('balance', 0).limit(20);
    const racers = students.filter((s) => withBalance!.some((w) => w.student_id === s.id));
    expect(racers.length).toBe(20);
    const results = await Promise.all(racers.map((s) => s.client.rpc('book_session', { p_session_id: last })));
    expect(results.filter((r) => !r.error).length).toBe(1);
    expect(results.filter((r) => r.error).every((r) => r.error!.message === 'BOOKING:session_full')).toBe(true);
  });

  it('a student sees only her own bookings among the 100', async () => {
    // Only 120 seats for 100 students: pick one who actually got a booking.
    const { data: any } = await service.from('bookings').select('student_id').in('session_id', sessions).limit(1).single();
    const someone = students.find((s) => s.id === any!.student_id)!;
    const { data } = await someone.client.from('bookings').select('student_id');
    expect(data!.length).toBeGreaterThan(0);
    expect(new Set(data!.map((b) => b.student_id))).toEqual(new Set([someone.id]));
  });
});
