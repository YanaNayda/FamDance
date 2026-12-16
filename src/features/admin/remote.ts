// Связь админки с Supabase: загрузка всех данных и запись изменений.
// Таблицы и права — в supabase/schema.sql. Здесь только перевод «строка базы ↔ тип экрана».
import { DEFAULT_PRICES, DEFAULT_RULES, type Prices, type Rules } from '@/constants/studio-rules';
import { supabase } from '@/lib/supabase';

import type { Business, ClassSession, DayKey, Hall, Student, TemplateClass, Teacher } from './mock-data';

const DAY_KEYS: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
const hhmm = (t: string) => t.slice(0, 5);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const same = (n: string) => ({ en: n, ru: n, he: n });

export type RemoteData = {
  myProfileId: string | null;
  adminName: string;
  studioName: string;
  rules: Rules;
  prices: Prices;
  businesses: Business[];
  halls: Hall[];
  styles: string[];
  teachers: Teacher[];
  template: TemplateClass[];
  sessions: ClassSession[];
  students: Student[];
  revenueByHall: Record<string, number>;
};

// Бросает ошибку с понятным текстом, если запрос не прошёл
function ok<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data as T;
}

export async function loadAll(userId: string): Promise<RemoteData> {
  const db = supabase!;
  const today = new Date();
  const weekEnd = new Date(today.getTime() + 6 * 86400000);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [me, settings, businesses, halls, styles, teachers, templates, sessions, students, memberships, freezes] = await Promise.all([
    db.from('profiles').select('id, full_name, role').eq('user_id', userId).maybeSingle(),
    db.from('studio_settings').select('*').eq('id', 1).maybeSingle(),
    db.from('businesses').select('id, name').order('name'),
    db.from('halls').select('*').order('id'),
    db.from('styles').select('name').order('name'),
    db.from('profiles').select('id, full_name, phone, email, styles, photo_url').eq('role', 'teacher').order('full_name'),
    db.from('class_templates').select('*').order('start_time'),
    db.from('session_overview').select('*').gte('date', iso(today)).lte('date', iso(weekEnd)).order('date').order('start_time'),
    db.from('student_overview').select('*').order('full_name'),
    db.from('membership_status').select('*'),
    db.from('freeze_requests').select('*').eq('status', 'pending'),
  ]);

  const meRow = ok(me, 'profile');
  if (!meRow) throw new Error('Профиль не найден: этот аккаунт не привязан к profiles');
  if (meRow.role !== 'admin') throw new Error('Этот аккаунт не администратор');
  const s = ok(settings, 'settings');
  const mRows = ok(memberships, 'memberships') ?? [];
  const fRows = ok(freezes, 'freeze_requests') ?? [];

  const revenueByHall: Record<string, number> = {};
  for (const m of mRows) {
    if (new Date(m.purchased_at) >= monthStart) revenueByHall[m.hall_id] = (revenueByHall[m.hall_id] ?? 0) + (m.price ?? 0);
  }

  return {
    myProfileId: meRow.id,
    adminName: meRow.full_name,
    studioName: s?.studio_name ?? 'FAM Dance Studio',
    rules: { ...DEFAULT_RULES, ...(s?.rules ?? {}) },
    prices: { ...DEFAULT_PRICES, ...(s?.prices ?? {}) },
    businesses: ok(businesses, 'businesses') ?? [],
    halls: (ok(halls, 'halls') ?? []).map((h) => ({ id: h.id, name: { en: h.name_en, ru: h.name_ru, he: h.name_he }, business: h.business_id ?? '', color: h.color, telegramChatId: h.telegram_chat_id ?? '' })),
    styles: (ok(styles, 'styles') ?? []).map((x) => x.name),
    teachers: (ok(teachers, 'teachers') ?? []).map((x) => ({ id: x.id, name: x.full_name, phone: x.phone ?? '', email: x.email ?? '', styles: x.styles ?? '', photoUri: x.photo_url ?? undefined })),
    template: (ok(templates, 'templates') ?? []).map((x) => ({ id: x.id, day: x.day, time: hhmm(x.start_time), style: x.style, hall: x.hall_id, teacher: x.teacher_id, capacity: x.capacity })),
    sessions: (ok(sessions, 'sessions') ?? []).map((x) => {
      const d = new Date(`${x.date}T00:00:00`);
      return {
        id: x.id, day: DAY_KEYS[d.getDay()] ?? 'sun', date: d.getDate(), time: hhmm(x.start_time), style: x.style, hall: x.hall_id,
        teacher: x.teacher_id ?? undefined, replacedTeacher: x.replaced_teacher_id ?? undefined, booked: x.booked, capacity: x.capacity, status: x.status,
      };
    }),
    students: (ok(students, 'students') ?? []).map((p) => {
      const fr = fRows.find((f) => f.student_id === p.id);
      return {
        id: p.id,
        name: same(p.full_name || p.phone || '—'),
        phone: p.phone ?? '',
        initials: initials(p.full_name ?? ''),
        hall: p.home_hall_id ?? '',
        veteran: p.veteran,
        usedTrial: p.used_trial,
        trialBooked: p.trial_booked,
        lastVisitDays: p.last_visit_days ?? undefined,
        freezeRequest: fr ? { id: fr.id, membershipId: fr.membership_id, days: fr.days, reason: fr.reason } : undefined,
        memberships: mRows.filter((m) => m.student_id === p.id).map((m) => ({
          id: m.id, style: m.style, hall: m.hall_id, plan: m.plan, lessonsLeft: m.lessons_left, daysLeft: m.days_left, frozenDays: m.frozen_days || undefined,
        })),
      };
    }),
    revenueByHall,
  };
}

// ── Запись изменений. Каждая функция — один запрос; права проверяет RLS в базе.
const db = () => supabase!;
const run = async (p: PromiseLike<{ error: { message: string } | null }>, what: string) => {
  const { error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
};

export const remote = {
  saveSettings: (r: Rules, p: Prices, studioName: string, myProfileId: string | null, adminName: string) => Promise.all([
    run(db().from('studio_settings').upsert({ id: 1, studio_name: studioName, rules: r, prices: p, updated_at: new Date().toISOString() }), 'settings'),
    myProfileId ? run(db().from('profiles').update({ full_name: adminName }).eq('id', myProfileId), 'admin name') : null,
  ]),
  addHall: (h: Hall) => run(db().from('halls').insert({ id: h.id, name_en: h.name.en, name_ru: h.name.ru, name_he: h.name.he, business_id: h.business || null, color: h.color }), 'hall'),
  removeHall: (id: string) => run(db().from('halls').delete().eq('id', id), 'hall'),
  setHallBusiness: (id: string, business: string) => run(db().from('halls').update({ business_id: business }).eq('id', id), 'hall'),
  setHallTelegram: (id: string, chat: string) => run(db().from('halls').update({ telegram_chat_id: chat.trim() || null }).eq('id', id), 'hall telegram'),
  renameBusiness: (id: string, name: string) => run(db().from('businesses').update({ name }).eq('id', id), 'business'),
  addStyle: (name: string) => run(db().from('styles').insert({ name }), 'style'),
  removeStyle: (name: string) => run(db().from('styles').delete().eq('name', name), 'style'),
  // notify_students → база отправит (или нет) сообщение в Telegram-группу зала (supabase/telegram.sql)
  patchSession: (id: string, change: { status?: string; teacher_id?: string; replaced_teacher_id?: string | null; notify_students: boolean }) =>
    run(db().from('class_sessions').update(change).eq('id', id), 'session'),
  setVeteran: (id: string, veteran: boolean) => run(db().from('profiles').update({ veteran }).eq('id', id), 'student'),
  addMembership: (m: { student_id: string; style: string; hall_id: string; plan: number; valid_days: number; price: number; payment_method: string; business_id: string | null }) =>
    run(db().from('memberships').insert({ ...m, lessons_left: m.plan }), 'membership'),
  setBalance: (id: string, lessons_left: number) => run(db().from('memberships').update({ lessons_left }).eq('id', id), 'membership'),
  freeze: (membershipId: string, frozen_days: number) => run(db().from('memberships').update({ frozen_days }).eq('id', membershipId), 'freeze'),
  resolveFreezeRequest: (id: string, status: 'approved' | 'declined') => run(db().from('freeze_requests').update({ status }).eq('id', id), 'freeze request'),
  announce: (audience: string, body: string, created_by: string | null) => run(db().from('announcements').insert({ audience, body, created_by }), 'announcement'),
  async saveTeacher(t: Teacher, isNew: boolean) {
    let photo_url = t.photoUri ?? null;
    // Фото с телефона/браузера (локальный файл) загружаем в Storage, в базу пишем ссылку
    if (photo_url && !photo_url.startsWith('http')) {
      const blob = await (await fetch(photo_url)).arrayBuffer();
      const path = `teachers/${Date.now()}.jpg`;
      const up = await db().storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (up.error) throw new Error(`photo: ${up.error.message}`);
      photo_url = db().storage.from('avatars').getPublicUrl(path).data.publicUrl;
    }
    const row = { role: 'teacher', full_name: t.name, phone: t.phone || null, email: t.email || null, styles: t.styles, photo_url };
    await run(isNew ? db().from('profiles').insert(row) : db().from('profiles').update(row).eq('id', t.id), 'teacher');
  },
  removeTeacher: (id: string) => run(db().from('profiles').delete().eq('id', id), 'teacher'),
};
