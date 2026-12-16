import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
// @ts-expect-error plain JS helper
import { localSupabaseEnv } from '../../scripts/local-env.mjs';

const env = localSupabaseEnv() as { url: string; anonKey: string; serviceKey: string };

export const service: SupabaseClient = createClient(env.url, env.serviceKey, { auth: { persistSession: false } });

/** A signed-out client, as the app has before sign-in. */
export const anonClient = () => createClient(env.url, env.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

export const PLAN_8_NEW = '00000000-0000-4000-d000-000000000001';
export const PLAN_4_NEW = '00000000-0000-4000-d000-000000000002';

export async function setClock(iso: string | null) {
  const { error } = await service.from('app_clock').update({ fake_now: iso }).eq('id', true);
  if (error) throw error;
}

type Role = 'student' | 'teacher' | 'admin';

export interface TestUser {
  id: string;
  client: SupabaseClient;
}

/** Creates a confirmed user (email + password, so tests don't need SMS) with the given role. */
export async function createUser(role: Role, opts: { waiver?: boolean; name?: string } = {}): Promise<TestUser> {
  const email = `${role}-${randomUUID().slice(0, 8)}@test.local`;
  const password = 'test-password-123';
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const id = data.user!.id;
  if (role !== 'student') {
    const { error: e } = await service.from('profiles').update({ role }).eq('id', id);
    if (e) throw e;
  }
  const client = createClient(env.url, env.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  if (role === 'student' && opts.waiver !== false) {
    const { error: regError } = await client.rpc('complete_registration', {
      p_first_name: opts.name ?? 'Test',
      p_last_name: 'Student',
      p_email: email,
      p_birth_date: '1995-05-05',
      p_language: 'en',
      p_accept_waiver: true,
    });
    if (regError) throw regError;
  }
  return { id, client };
}

/** A fresh style + hall so each test is isolated from the others and from demo data. */
export async function createStyleAndHall() {
  const tag = randomUUID().slice(0, 8);
  const { data: style, error: e1 } = await service.from('styles').insert({ name: `Style ${tag}` }).select().single();
  if (e1) throw e1;
  const { data: hall, error: e2 } = await service.from('halls').insert({ name: `Hall ${tag}`, address: 'Test st. 1' }).select().single();
  if (e2) throw e2;
  return { styleId: style.id as string, hallId: hall.id as string };
}

export async function createSession(p: { styleId: string; hallId: string; teacherId?: string; startsAt: string; capacity?: number }) {
  const { data, error } = await service
    .from('class_sessions')
    .insert({ style_id: p.styleId, hall_id: p.hallId, teacher_id: p.teacherId ?? null, starts_at: p.startsAt, capacity: p.capacity ?? 12 })
    .select()
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function addSubscription(admin: TestUser, studentId: string, styleId: string, hallId: string, plan = PLAN_8_NEW) {
  const { data, error } = await admin.client.rpc('add_manual_subscription', {
    p_student_id: studentId, p_plan_type_id: plan, p_style_id: styleId, p_hall_id: hallId, p_note: 'cash',
  });
  if (error) throw error;
  return data as string;
}

export async function subStatus(client: SupabaseClient, subId: string) {
  const { data, error } = await client.from('subscription_status_v').select('*').eq('id', subId).single();
  if (error) throw error;
  return data as { status: string; balance: number; start_date: string | null; last_valid_date: string | null; activation_deadline: string };
}

/** Calls an RPC and returns the error code (e.g. "BOOKING:registration_closed") or null on success. */
export async function rpcError(client: SupabaseClient, fn: string, args: Record<string, unknown>) {
  const { error } = await client.rpc(fn, args);
  return error ? error.message : null;
}
