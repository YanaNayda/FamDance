// Sign-in, validation and password recovery in the browser.
// SMS code is the main sign-in (spec 1.6); email + password is the backup, reset by an email link.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
// @ts-expect-error plain JS helper
import { localSupabaseEnv } from '../../scripts/local-env.mjs';

const env = localSupabaseEnv();
const service = createClient(env.url, env.serviceKey, { auth: { persistSession: false } });

const MAILPIT = 'http://127.0.0.1:54324';
const EMAIL = 'maya.e2e@example.com';

async function linkFromEmail(to: string, type: 'recovery' | 'email_change'): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    for (const m of ((await res.json()) as { messages: { ID: string }[] }).messages ?? []) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { HTML: string };
      const href = msg.HTML.match(new RegExp(`href="(http[^"]*type=${type})"`));
      if (href) return new URL(href[1].replace(/&amp;/g, '&')).pathname + new URL(href[1].replace(/&amp;/g, '&')).search;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no ${type} email for ${to}`);
}

async function newPage(browser: Browser) {
  return (await browser.newContext()).newPage();
}

async function signOut(page: Page) {
  await page.getByRole('tab', { name: 'My profile' }).click();
  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('entry-dancer')).toBeVisible();
}

/** Gives a demo staff member an email + password, so wrong-entry checks don't use up SMS codes
 *  (a new code for the same number is allowed once a minute, and phase1-flow signs these numbers in by SMS). */
async function givePassword(phone: string, email: string) {
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.phone === phone);
  if (!user) throw new Error(`no demo user ${phone}`);
  const { error } = await service.auth.admin.updateUserById(user.id, { email, password: 'Staff2026', email_confirm: true });
  if (error) throw error;
}

test('three profiles: the role comes from the account, not from the button', async ({ browser }) => {
  await givePassword('972500000002', 'anna.e2e@example.com');
  await givePassword('972500000001', 'admin.e2e@example.com');
  const page = await newPage(browser);
  await page.goto('/');
  await expect(page.getByText('Sign in as')).toBeVisible();
  for (const e of ['Dancer', 'Teacher', 'Admin']) await expect(page.getByText(e, { exact: true })).toBeVisible();

  const byEmail = async (entry: string, email: string) => {
    await page.getByTestId(`entry-${entry}`).click();
    await page.getByTestId('method-Email & password').click();
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('password-input').fill('Staff2026');
    await page.getByTestId('sign-in-email').click();
  };
  const bySms = async (entry: string, phone: string) => {
    await page.getByTestId(`entry-${entry}`).click();
    await page.getByTestId('phone-input').fill(phone);
    await page.getByTestId('send-code').click();
    await page.getByTestId('code-input').fill('123456');
    await page.getByTestId('verify-code').click();
  };

  // The teacher Anna through "Dancer" → refused and signed out again.
  await byEmail('dancer', 'anna.e2e@example.com');
  await expect(page.getByText('This account is not registered as Dancer')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('entry-dancer')).toBeVisible(); // still signed out

  // The manager through "Teacher" → refused.
  await byEmail('teacher', 'admin.e2e@example.com');
  await expect(page.getByText('This account is not registered as Teacher')).toBeVisible();

  // The teacher Anna through "Admin" → refused: a teacher can't get into the manager's screens.
  await page.getByTestId('change-entry').click();
  await byEmail('admin', 'anna.e2e@example.com');
  await expect(page.getByText('This account is not registered as Admin')).toBeVisible();

  // An unknown number through "Teacher" (SMS) → refused; only numbers the studio registered are staff.
  await page.getByTestId('change-entry').click();
  await bySms('teacher', '050-000-0008');
  await expect(page.getByText('This account is not registered as Teacher')).toBeVisible();

  // The right doors: the manager through "Admin", the teacher Maria through "Teacher".
  await page.getByTestId('change-entry').click();
  await byEmail('admin', 'admin.e2e@example.com');
  await expect(page.getByRole('tab', { name: 'Students' })).toBeVisible();
  const maria = await newPage(browser);
  await maria.goto('/');
  await maria.getByTestId('entry-teacher').click();
  await maria.getByTestId('phone-input').fill('050-000-0006');
  await maria.getByTestId('send-code').click();
  await maria.getByTestId('code-input').fill('123456');
  await maria.getByTestId('verify-code').click();
  await expect(maria.getByRole('heading', { name: 'My classes' })).toBeVisible();

  // Russian labels on the entry screen.
  const ru = await newPage(browser);
  await ru.goto('/');
  await ru.getByTestId('lang-Русский').click();
  await expect(ru.getByText('Войти как')).toBeVisible();
  await expect(ru.getByText('Танцовщица', { exact: true })).toBeVisible();
});

test('SMS sign-in with validation → add password → reset it by email', async ({ browser }) => {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' });
  const page = await newPage(browser);
  await page.goto('/');
  await page.getByTestId('entry-dancer').click();

  // Phone and code are checked before anything is sent.
  await page.getByTestId('phone-input').fill('12345');
  await page.getByTestId('send-code').click();
  await expect(page.getByTestId('phone-input-error')).toHaveText('Enter an Israeli mobile number, e.g. 050-123-4567');
  await page.getByTestId('phone-input').fill('050-000-0004');
  await page.getByTestId('send-code').click();
  await expect(page.getByText('We sent a code to 0500000004')).toBeVisible();
  await expect(page.getByTestId('resend-code')).toBeDisabled(); // 60 s before a new code
  await page.getByTestId('code-input').fill('123');
  await page.getByTestId('verify-code').click();
  await expect(page.getByTestId('code-input-error')).toBeVisible();
  await page.getByTestId('code-input').fill('111111');
  await page.getByTestId('verify-code').click();
  await expect(page.getByText('The code is wrong or expired', { exact: false })).toBeVisible();
  await page.getByTestId('code-input').fill('123456');
  await page.getByTestId('verify-code').click();

  // Registration: every field is required and checked.
  await page.getByTestId('onboarding-next').click();
  await expect(page.getByTestId('first-name-error')).toHaveText('Required');
  await expect(page.getByTestId('email-error')).toBeVisible();
  await expect(page.getByTestId('birth-date-error')).toBeVisible();
  await page.getByTestId('first-name').fill('Maya');
  await page.getByTestId('last-name').fill('Cohen');
  await page.getByTestId('email').fill('maya@example');
  await page.getByTestId('birth-date').fill('2035-01-01');
  await page.getByTestId('onboarding-next').click();
  await expect(page.getByTestId('email-error')).toHaveText('Enter a valid email, e.g. name@example.com');
  await expect(page.getByTestId('birth-date-error')).toContainText('future');
  await page.getByTestId('email').fill(EMAIL);
  await page.getByTestId('birth-date').fill('1998-09-30');
  await page.getByTestId('onboarding-next').click();
  await page.getByTestId('waiver-checkbox').click();
  await page.getByTestId('waiver-confirm').click();
  await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible();

  // Profile: add email + password (backup). Weak password and mismatch are refused.
  await page.getByRole('tab', { name: 'My profile' }).click();
  await page.getByTestId('backup-open').click();
  await expect(page.getByTestId('backup-email')).toHaveValue(EMAIL);
  await page.getByTestId('backup-password').fill('abc');
  await page.getByTestId('backup-confirm').fill('abc');
  await page.getByTestId('backup-save').click();
  await expect(page.getByTestId('backup-confirm-error')).toContainText('8');
  await page.getByTestId('backup-password').fill('Dance2026');
  await page.getByTestId('backup-confirm').fill('Dance2027');
  await page.getByTestId('backup-save').click();
  await expect(page.getByTestId('backup-confirm-error')).toHaveText('The passwords do not match');
  await page.getByTestId('backup-confirm').fill('Dance2026');
  await page.getByTestId('backup-save').click();
  await expect(page.getByTestId('backup-signin')).toContainText(`We sent a confirmation link to ${EMAIL}`);

  // She opens the confirmation link from her inbox.
  await page.goto(await linkFromEmail(EMAIL, 'email_change'));
  await expect(page.getByText('Your email is confirmed')).toBeVisible();
  await page.getByTestId('confirm-continue').click();
  await page.getByRole('tab', { name: 'My profile' }).click();
  await expect(page.getByTestId('backup-signin')).toContainText(`You can also sign in with ${EMAIL}`);
  await signOut(page);

  // Email sign-in: wrong password, then "forgot password".
  await page.getByTestId('entry-dancer').click();
  await page.getByTestId('method-Email & password').click();
  await page.getByTestId('email-input').fill(EMAIL);
  await page.getByTestId('password-input').fill('Wrong12345');
  await page.getByTestId('sign-in-email').click();
  await expect(page.getByText('Wrong email or password.')).toBeVisible();
  await page.getByTestId('forgot-link').click();
  await page.getByTestId('forgot-email').fill(EMAIL);
  await page.getByTestId('send-reset-link').click();
  await expect(page.getByText('If this email is registered, a reset link is on its way', { exact: false })).toBeVisible();

  // The reset link opens on another device: choose a new password, signed in right away.
  const resetPath = await linkFromEmail(EMAIL, 'recovery');
  const phone2 = await newPage(browser);
  await phone2.goto(resetPath);
  await phone2.getByTestId('new-password').fill('Heels2027x');
  await phone2.getByTestId('confirm-password').fill('Heels2027y');
  await phone2.getByTestId('save-password').click();
  await expect(phone2.getByTestId('confirm-password-error')).toHaveText('The passwords do not match');
  await phone2.getByTestId('confirm-password').fill('Heels2027x');
  await phone2.getByTestId('save-password').click();
  await expect(phone2.getByText('Your password was changed. You are signed in.')).toBeVisible();
  await phone2.getByTestId('reset-continue').click();
  await expect(phone2.getByRole('heading', { name: 'Schedule' })).toBeVisible();

  // The same link can't be used twice.
  const phone3 = await newPage(browser);
  await phone3.goto(resetPath);
  await expect(phone3.getByText('This link is invalid or has expired')).toBeVisible();

  // Back on the first phone: the new password works.
  await page.getByTestId('back-to-signin').click();
  await page.getByTestId('email-input').fill(EMAIL);
  await page.getByTestId('password-input').fill('Heels2027x');
  await page.getByTestId('sign-in-email').click();
  await expect(page.getByRole('heading', { name: 'Schedule' })).toBeVisible();
});
