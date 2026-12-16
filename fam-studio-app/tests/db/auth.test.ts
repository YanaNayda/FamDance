/**
 * Sign-in, validation and password recovery.
 * Main sign-in is an SMS code (spec 1.6). Decision: email + password as a backup, reset by email.
 * Emails are read from the local Mailpit inbox that `supabase start` runs.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { anonClient, createUser, rpcError, service, setClock } from './helpers';

const MAILPIT = 'http://127.0.0.1:54324';
const PHONE = '972500000007'; // test number: code 123456, no SMS is sent
const CODE = '123456';

async function deleteUserByPhone(phone: string) {
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users.filter((x) => x.phone === phone)) await service.auth.admin.deleteUser(u.id);
}

/** Waits for the newest email to `to` and returns the token_hash from its link. */
async function tokenFromEmail(to: string, type: 'recovery' | 'email_change'): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const list = (await res.json()) as { messages: { ID: string }[] };
    for (const m of list.messages ?? []) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { HTML: string; Text: string };
      const body = `${msg.HTML} ${msg.Text}`;
      const match = body.match(new RegExp(`token_hash=([A-Za-z0-9_-]+)(?:&amp;|&)type=${type}`));
      if (match) return match[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no ${type} email for ${to}`);
}

async function phoneSignIn() {
  const client = anonClient();
  const sent = await client.auth.signInWithOtp({ phone: PHONE });
  expect(sent.error).toBeNull();
  const { data, error } = await client.auth.verifyOtp({ phone: PHONE, token: CODE, type: 'sms' });
  expect(error).toBeNull();
  return { client, userId: data.user!.id };
}

beforeAll(async () => {
  await setClock(null);
  await deleteUserByPhone(PHONE);
  await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' });
});
afterAll(() => deleteUserByPhone(PHONE));

describe('registration: all fields required, checked on the server too', () => {
  const base = { p_first_name: 'Dana', p_last_name: 'Levi', p_email: 'Dana@Example.com', p_birth_date: '1996-04-12', p_language: 'ru', p_accept_waiver: true };

  it.each([
    ['empty first name', { p_first_name: '  ' }, 'REGISTRATION:name_required'],
    ['name over 60 characters', { p_last_name: 'x'.repeat(61) }, 'REGISTRATION:name_too_long'],
    ['no email', { p_email: '' }, 'REGISTRATION:email_required'],
    ['bad email', { p_email: 'dana@example' }, 'REGISTRATION:email_invalid'],
    ['no birth date', { p_birth_date: null }, 'REGISTRATION:birth_date_required'],
    ['birth date in the future', { p_birth_date: '2030-01-01' }, 'REGISTRATION:birth_date_future'],
    ['younger than 5', { p_birth_date: '2024-01-01' }, 'REGISTRATION:birth_date_too_young'],
    ['unknown language', { p_language: 'he' }, 'REGISTRATION:language_invalid'],
    ['waiver not accepted', { p_accept_waiver: false }, 'REGISTRATION:waiver_required'],
  ])('%s → refused', async (_name, change, code) => {
    const s = await createUser('student', { waiver: false });
    expect(await rpcError(s.client, 'complete_registration', { ...base, ...change })).toBe(code);
    const { data } = await s.client.from('profiles').select('waiver_accepted_at').eq('id', s.id).single();
    expect(data!.waiver_accepted_at).toBeNull();
  });

  it('valid form → saved, email stored in lower case', async () => {
    const s = await createUser('student', { waiver: false });
    const { error } = await s.client.rpc('complete_registration', base);
    expect(error).toBeNull();
    const { data } = await s.client.from('profiles').select('email, birth_date, language, waiver_accepted_at').eq('id', s.id).single();
    expect(data).toMatchObject({ email: 'dana@example.com', birth_date: '1996-04-12', language: 'ru' });
    expect(data!.waiver_accepted_at).not.toBeNull();
  });
});

describe('backup sign-in and password recovery', () => {
  const email = `dana-${randomUUID().slice(0, 8)}@example.com`;
  const password = 'Dance2026';
  const newPassword = 'Heels2027x';

  it('SMS user adds email + password; works only after the email is confirmed', async () => {
    const { client, userId } = await phoneSignIn();

    const weak = await client.auth.updateUser({ email, password: 'short1' });
    expect(weak.error?.code).toBe('weak_password');
    const noDigit = await client.auth.updateUser({ email, password: 'onlyletters' });
    expect(noDigit.error?.code).toBe('weak_password');

    const { data, error } = await client.auth.updateUser({ email, password });
    expect(error).toBeNull();
    expect(data.user!.new_email).toBe(email);

    // Not confirmed yet: password sign-in with this email is not possible.
    const early = await anonClient().auth.signInWithPassword({ email, password });
    expect(early.error).not.toBeNull();

    const token = await tokenFromEmail(email, 'email_change');
    const confirmed = await anonClient().auth.verifyOtp({ token_hash: token, type: 'email_change' });
    expect(confirmed.error).toBeNull();

    const signIn = await anonClient().auth.signInWithPassword({ email, password });
    expect(signIn.error).toBeNull();
    expect(signIn.data.user!.id).toBe(userId);
    expect(signIn.data.user!.phone).toBe(PHONE); // same account, SMS still works

    const { data: profile } = await service.from('profiles').select('email').eq('id', userId).single();
    expect(profile!.email).toBe(email);
  });

  it('wrong password → invalid_credentials', async () => {
    const { error } = await anonClient().auth.signInWithPassword({ email, password: 'Wrong12345' });
    expect(error?.code).toBe('invalid_credentials');
  });

  it('forgot password: email link → new password; old one stops working', async () => {
    await fetch(`${MAILPIT}/api/v1/messages`, { method: 'DELETE' });
    const req = await anonClient().auth.resetPasswordForEmail(email);
    expect(req.error).toBeNull();

    const token = await tokenFromEmail(email, 'recovery');
    const client = anonClient();
    const verified = await client.auth.verifyOtp({ token_hash: token, type: 'recovery' });
    expect(verified.error).toBeNull();

    // The link can be used only once.
    const again = await anonClient().auth.verifyOtp({ token_hash: token, type: 'recovery' });
    expect(again.error).not.toBeNull();

    const tooWeak = await client.auth.updateUser({ password: '1234567' });
    expect(tooWeak.error?.code).toBe('weak_password');
    const { error } = await client.auth.updateUser({ password: newPassword });
    expect(error).toBeNull();

    expect((await anonClient().auth.signInWithPassword({ email, password: newPassword })).error).toBeNull();
    expect((await anonClient().auth.signInWithPassword({ email, password })).error?.code).toBe('invalid_credentials');
  });

  it('reset for an unknown email looks the same and sends nothing', async () => {
    const unknown = `nobody-${randomUUID().slice(0, 8)}@example.com`;
    const { error } = await anonClient().auth.resetPasswordForEmail(unknown);
    expect(error).toBeNull();
    await new Promise((r) => setTimeout(r, 1000));
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${unknown}"`)}`);
    expect(((await res.json()) as { messages: unknown[] }).messages ?? []).toHaveLength(0);
  });

  it('invalid or forged reset link is refused', async () => {
    const { error } = await anonClient().auth.verifyOtp({ token_hash: 'pkce_forged0000', type: 'recovery' });
    expect(error).not.toBeNull();
  });
});
