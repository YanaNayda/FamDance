// Phase 1 end-to-end: manager adds a subscription -> student books -> teacher marks attendance.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
// @ts-expect-error plain JS helper
import { localSupabaseEnv } from '../../scripts/local-env.mjs';

const env = localSupabaseEnv();
const service = createClient(env.url, env.serviceKey, { auth: { persistSession: false } });

async function signIn(page: Page, phone: string, entry: 'dancer' | 'teacher' | 'admin') {
  await page.goto('/');
  await page.getByTestId(`entry-${entry}`).click();
  await page.getByTestId('phone-input').fill(phone);
  await page.getByTestId('send-code').click();
  await page.getByTestId('code-input').fill('123456');
  await page.getByTestId('verify-code').click();
}

async function newPage(browser: Browser) {
  const context = await browser.newContext();
  return context.newPage();
}

const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

test('subscription -> booking -> attendance, in English and Russian', async ({ browser }) => {
  // The next Heels class in Bat Yam that is still open for booking (more than 3 hours away).
  const { data: next } = await service
    .from('schedule_v')
    .select('id, starts_at, session_date')
    .eq('style_name', 'Heels')
    .eq('hall_name', 'Bat Yam')
    .gt('starts_at', new Date(Date.now() + 3 * 3_600_000).toISOString())
    .order('starts_at')
    .limit(1)
    .single();
  expect(next).not.toBeNull();
  const card = `session-Heels-${next!.session_date}`;

  // 1. A new student signs up with her phone, fills in her details and accepts the statement.
  const student = await newPage(browser);
  await signIn(student, '050-000-0003', 'dancer');
  await student.getByTestId('first-name').fill('Dana');
  await student.getByTestId('last-name').fill('Levi');
  await student.getByTestId('email').fill('dana@example.com');
  await student.getByTestId('birth-date').fill('1996-04-12');
  await student.getByTestId('onboarding-next').click();
  await expect(student.getByTestId('waiver-confirm')).toBeDisabled();
  await student.getByTestId('waiver-checkbox').click();
  await student.getByTestId('waiver-confirm').click();
  await expect(student.getByRole('heading', { name: 'Schedule' })).toBeVisible();

  // Without a subscription, booking is refused with a clear message.
  await student.getByTestId(card).getByTestId('book').click();
  await expect(student.getByTestId(card)).toContainText('no subscription for this style');

  // 2. The manager adds an 8-lesson subscription (paid in cash) for Heels in Bat Yam.
  const admin = await newPage(browser);
  await signIn(admin, '050-000-0001', 'admin');
  await admin.getByRole('tab', { name: 'Students' }).click();
  await admin.getByTestId('student-Dana Levi').click();
  await admin.getByTestId('sub-plan-8 lessons (new) · ₪600').click();
  await admin.getByTestId('sub-style-Heels').click();
  await admin.getByTestId('sub-hall-Bat Yam').click();
  await admin.getByTestId('sub-add').click();
  await expect(admin.getByText('Subscription added')).toBeVisible();
  await expect(admin.getByText('8 lessons left')).toBeVisible();

  // 3. The student books the class: 7 left, valid from the class date for 31 days.
  await student.reload();
  await student.getByTestId(card).getByTestId('book').click();
  await expect(student.getByTestId(card)).toContainText('Booked! See you in class.');
  await expect(student.getByTestId(card)).toContainText('Free cancellation until');

  await student.getByRole('tab', { name: 'My profile' }).click();
  await expect(student.getByTestId('lessons-left')).toHaveText('7 lessons left');
  const lastValid = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${addDays(next!.session_date, 30)}T00:00:00Z`));
  await expect(student.getByTestId('valid-until')).toHaveText(`Valid until ${lastValid}`);

  // Russian: the same profile, translated.
  await student.getByTestId('lang-Русский').click();
  await expect(student.getByTestId('lessons-left')).toHaveText('Осталось занятий: 7');

  // 4. On the day of the class, the teacher sees Dana on the roster and marks her as attended.
  const classTime = new Date(next!.starts_at);
  const after = new Date(classTime.getTime() + 75 * 60_000);
  await service.from('app_clock').update({ fake_now: after.toISOString() }).eq('id', true);
  try {
    const teacherCtx = await browser.newContext();
    const teacher = await teacherCtx.newPage();
    await teacher.clock.setFixedTime(after);
    await signIn(teacher, '050-000-0002', 'teacher');
    await teacher.getByTestId(`roster-link-Heels-${next!.session_date}`).click();
    const row = teacher.getByTestId('roster-Dana Levi');
    await expect(row).toContainText('7 left');
    await row.getByTestId('mark-attended').click();
    await expect(row.getByTestId('mark-attended')).toContainText('✓');

    // 5. The student's attendance journal shows it (in Russian, as she chose).
    await student.clock.setFixedTime(after);
    await student.reload();
    await expect(student.getByTestId('journal-row').first()).toContainText('Была');
    await expect(student.getByTestId('lessons-left')).toHaveText('Осталось занятий: 7');
  } finally {
    await service.from('app_clock').update({ fake_now: null }).eq('id', true);
  }
});
