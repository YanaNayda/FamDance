// Creates the demo staff users and weekly classes on the local Supabase stack.
// Run after `npx supabase db reset`:  node scripts/seed-demo.mjs
import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'node:fs';
import { localSupabaseEnv } from './local-env.mjs';

const { url, anonKey, serviceKey } = localSupabaseEnv();
const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

const STAFF = ['972500000001', '972500000002', '972500000006'];
const ids = {};
for (const phone of STAFF) {
  const { data, error } = await admin.auth.admin.createUser({ phone, phone_confirm: true });
  if (error && !/already/i.test(error.message)) throw error;
  if (data?.user) ids[phone] = data.user.id;
}
if (Object.keys(ids).length < STAFF.length) {
  const { data } = await admin.from('profiles').select('id, phone').in('phone', STAFF);
  for (const p of data ?? []) ids[p.phone] = p.id;
}

const HEELS = '00000000-0000-4000-c000-000000000001';
const JAZZ = '00000000-0000-4000-c000-000000000002';
const STRETCH = '00000000-0000-4000-c000-000000000003';
const BAT_YAM = '00000000-0000-4000-b000-000000000001';
const PETAH_TIKVA = '00000000-0000-4000-b000-000000000002';
const anna = ids['972500000002'];
const maria = ids['972500000006'];

const { count } = await admin.from('class_templates').select('*', { count: 'exact', head: true });
if (!count) {
  const today = new Date().toISOString().slice(0, 10);
  const templates = [
    { style_id: HEELS, hall_id: BAT_YAM, teacher_id: anna, weekday: 0, start_time: '19:00' },
    { style_id: HEELS, hall_id: BAT_YAM, teacher_id: anna, weekday: 2, start_time: '19:00' },
    { style_id: JAZZ, hall_id: PETAH_TIKVA, teacher_id: maria, weekday: 1, start_time: '20:00' },
    { style_id: JAZZ, hall_id: PETAH_TIKVA, teacher_id: maria, weekday: 3, start_time: '20:00' },
    { style_id: STRETCH, hall_id: BAT_YAM, teacher_id: maria, weekday: 5, start_time: '10:00', capacity: 8 },
  ].map((t) => ({ capacity: 12, duration_min: 60, valid_from: today, ...t }));
  const { error } = await admin.from('class_templates').insert(templates);
  if (error) throw error;
}

// Optional: --students=100 adds demo students, each with an 8-lesson subscription for one class group.
// They can't sign in (no test code for their numbers); they fill the lists and the classes.
const studentsArg = process.argv.find((a) => a.startsWith('--students='));
const extra = studentsArg ? Number(studentsArg.split('=')[1]) : 0;
if (extra > 0) {
  const groups = [[HEELS, BAT_YAM], [JAZZ, PETAH_TIKVA], [STRETCH, BAT_YAM]];
  const first = ['Alina', 'Dana', 'Eva', 'Inna', 'Katya', 'Lena', 'Maya', 'Noa', 'Olga', 'Sasha', 'Tamar', 'Yulia'];
  const last = ['Levi', 'Cohen', 'Ivanova', 'Petrova', 'Mizrahi', 'Smirnova', 'Peretz', 'Kuznetsova', 'Biton', 'Orlova'];
  let created = 0;
  for (let i = 1; i <= extra; i++) {
    const phone = `972510${String(i).padStart(6, '0')}`;
    const { data, error } = await admin.auth.admin.createUser({ phone, phone_confirm: true });
    if (error) {
      if (/already/i.test(error.message)) continue;
      throw error;
    }
    const id = data.user.id;
    await admin.from('profiles').update({
      first_name: first[i % first.length], last_name: `${last[i % last.length]} ${i}`,
      birth_date: `199${i % 10}-0${1 + (i % 9)}-1${i % 10}`, waiver_accepted_at: new Date().toISOString(),
      is_veteran: i % 3 === 0,
    }).eq('id', id);
    const [style_id, hall_id] = groups[i % groups.length];
    const { data: sub, error: subError } = await admin.from('subscriptions').insert({
      student_id: id, style_id, hall_id, lessons: 8, source: 'import', note: 'demo data',
    }).select('id').single();
    if (subError) throw subError;
    await admin.from('credit_ledger').insert({ subscription_id: sub.id, student_id: id, delta: 8, kind: 'purchase', reason: 'demo data' });
    created++;
  }
  console.log(`Demo students added: ${created}`);
}

const { count: sessions } = await admin.from('class_sessions').select('*', { count: 'exact', head: true });

// Local-only config for the Expo app (the anon key is public by design).
writeFileSync(
  new URL('../apps/mobile/.env.local', import.meta.url),
  `EXPO_PUBLIC_SUPABASE_URL=${url}\nEXPO_PUBLIC_SUPABASE_ANON_KEY=${anonKey}\n`,
);

console.log(`Demo staff: ${Object.keys(ids).length}, sessions generated: ${sessions}. Wrote apps/mobile/.env.local`);
