// Связь админки с Supabase: загрузка всех данных и запись изменений.
// Схема базы — supabase/migrations (0001–0002 dorav32: расписание, абонементы, журнал баланса;
// 0003 — дополнения админки и Telegram). Здесь только перевод «строка базы ↔ тип экрана».
//
// Важно: баланс абонемента в базе не хранится числом — это сумма журнала credit_ledger.
// Поэтому абонемент, баланс и заморозку меняем через функции базы (rpc), а не прямым update.
import { DEFAULT_PRICES, DEFAULT_RULES, type Prices, type Rules } from '@/constants/studio-rules';
import { supabase } from '@/lib/supabase';

import type { Business, ClassSession, DayKey, Hall, Student, TemplateClass, Teacher } from './mock-data';

const DAYS: (DayKey | null)[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', null];
const hhmm = (t: string) => t.slice(0, 5);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
const fullName = (p: { first_name: string | null; last_name?: string | null }) => [p.first_name, p.last_name].filter(Boolean).join(' ');
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
const same = (n: string) => ({ en: n, ru: n, he: n });
const INVITE = 'invite:';

// Стили в базе — строки с id, а экраны работают с названиями. Запоминаем соответствие при загрузке.
let styleIds: Record<string, string> = {};
const styleId = (name: string) => {
  const id = styleIds[name];
  if (!id) throw new Error(`Стиль «${name}» не найден в базе`);
  return id;
};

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
  const today = ymd(new Date());
  const weekEnd = ymd(new Date(Date.now() + 6 * 86400000));
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [me, settings, businesses, halls, styles, teachers, invites, templates, sessions, students, subs, subsRaw, freezes] = await Promise.all([
    db.from('profiles').select('id, role, first_name, last_name').eq('id', userId).maybeSingle(),
    db.from('studio_settings').select('*').eq('id', 1).maybeSingle(),
    db.from('businesses').select('id, name').order('name'),
    db.from('halls').select('*').order('created_at'),
    db.from('styles').select('id, name').order('name'),
    db.from('profiles').select('id, first_name, last_name, phone, email, teacher_styles, photo_url').eq('role', 'teacher').order('first_name'),
    db.from('staff_invites').select('*').eq('role', 'teacher'),
    db.from('class_templates').select('*').eq('active', true).order('start_time'),
    db.from('schedule_v').select('*').gte('session_date', today).lte('session_date', weekEnd).order('starts_at'),
    db.from('profiles').select('id, first_name, last_name, phone, email, is_veteran').eq('role', 'student').order('first_name'),
    db.from('subscription_status_v').select('id, student_id, style_name, hall_id, lessons, status, last_valid_date, balance'),
    db.from('subscriptions').select('id, hall_id, price_paid, purchased_at, frozen_days'),
    db.from('freeze_requests').select('*').eq('status', 'pending'),
  ]);

  const meRow = ok(me, 'profile');
  if (!meRow) throw new Error('Профиль не найден: этот аккаунт не привязан к profiles');
  if (meRow.role !== 'admin') throw new Error('Этот аккаунт не администратор');
  const s = ok(settings, 'settings');
  const styleRows = ok(styles, 'styles') ?? [];
  styleIds = Object.fromEntries(styleRows.map((x) => [x.name, x.id]));
  const styleName = (id: string) => styleRows.find((x) => x.id === id)?.name ?? '—';
  const subRows = ok(subs, 'subscriptions') ?? [];
  const rawRows = ok(subsRaw, 'subscriptions') ?? [];
  const fRows = ok(freezes, 'freeze_requests') ?? [];
  const teacherRows = ok(teachers, 'teachers') ?? [];

  const revenueByHall: Record<string, number> = {};
  for (const r of rawRows) {
    if (r.purchased_at >= monthStart) revenueByHall[r.hall_id] = (revenueByHall[r.hall_id] ?? 0) + Number(r.price_paid ?? 0);
  }

  // Преподаватели: уже вошедшие (profiles) + приглашённые, которые ещё не зарегистрировались
  const registered = new Set(teacherRows.map((t) => t.phone?.replace('+', '')).filter(Boolean));
  const teacherList: Teacher[] = [
    ...teacherRows.map((x) => ({
      id: x.id, name: fullName(x) || '—', phone: x.phone ?? '', email: x.email ?? '', styles: x.teacher_styles ?? '', photoUri: x.photo_url ?? undefined,
    })),
    ...(ok(invites, 'invites') ?? []).filter((i) => !registered.has(i.phone)).map((i) => ({
      id: INVITE + i.phone, name: fullName(i) || i.phone, phone: i.phone, email: i.email ?? '', styles: i.teacher_styles ?? '', photoUri: i.photo_url ?? undefined,
    })),
  ];

  return {
    myProfileId: meRow.id,
    adminName: fullName(meRow),
    studioName: s?.studio_name ?? 'FAM Dance Studio',
    rules: { ...DEFAULT_RULES, ...(s?.rules ?? {}) },
    prices: { ...DEFAULT_PRICES, ...(s?.prices ?? {}) },
    businesses: ok(businesses, 'businesses') ?? [],
    halls: (ok(halls, 'halls') ?? []).map((h) => ({
      id: h.id, name: { en: h.name, ru: h.name_ru || h.name, he: h.name_he || h.name }, business: h.business_id ?? '', color: h.color, telegramChatId: h.telegram_chat_id ?? '',
    })),
    styles: styleRows.map((x) => x.name),
    teachers: teacherList,
    template: (ok(templates, 'templates') ?? []).filter((x) => DAYS[x.weekday]).map((x) => ({
      id: x.id, day: DAYS[x.weekday]!, time: hhmm(x.start_time), style: styleName(x.style_id), hall: x.hall_id, teacher: x.teacher_id ?? '', capacity: x.capacity,
    })),
    sessions: (ok(sessions, 'sessions') ?? []).map((x) => ({
      id: x.id,
      day: DAYS[new Date(`${x.session_date}T12:00:00`).getDay()] ?? 'sun',
      date: Number(x.session_date.slice(8, 10)),
      time: new Date(x.starts_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jerusalem' }),
      style: x.style_name,
      hall: x.hall_id,
      // На экране: кто ведёт сейчас (замена, если есть) и кого заменили
      teacher: x.substitute_teacher_id ?? x.teacher_id ?? undefined,
      replacedTeacher: x.substitute_teacher_id ? x.teacher_id ?? undefined : undefined,
      booked: x.booked_count,
      capacity: x.capacity,
      status: x.status,
    })),
    students: (ok(students, 'students') ?? []).map((p) => {
      const name = fullName(p) || p.phone || p.email || '—';
      const fr = fRows.find((f) => f.student_id === p.id);
      const mine = subRows.filter((m) => m.student_id === p.id);
      return {
        id: p.id,
        name: same(name),
        phone: p.phone ? p.phone.replace(/^\+?972/, '0') : '',
        initials: initials(name),
        hall: mine[0]?.hall_id ?? '',
        veteran: p.is_veteran,
        freezeRequest: fr ? { id: fr.id, membershipId: fr.subscription_id ?? undefined, days: fr.days, reason: fr.reason } : undefined,
        memberships: mine.map((m) => ({
          id: m.id,
          style: m.style_name,
          hall: m.hall_id,
          plan: m.lessons === 4 ? 4 : 8,
          lessonsLeft: m.balance,
          // Ещё не начался → полный срок; закончился → 0
          daysLeft: m.last_valid_date ? Math.max(0, daysBetween(today, m.last_valid_date) + 1) : DEFAULT_RULES.membershipDays,
          frozenDays: rawRows.find((r) => r.id === m.id)?.frozen_days || undefined,
        })),
      };
    }),
    revenueByHall,
  };
}

// ── Запись изменений. Права проверяет база (RLS и проверка is_admin() внутри функций).
const db = () => supabase!;
const run = async (p: PromiseLike<{ error: { message: string } | null }>, what: string) => {
  const { error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
};
// Телефон для приглашения — как его хранит Supabase Auth: 9725XXXXXXXX (без плюса)
const authPhone = (input: string) => {
  const d = input.replace(/\D/g, '');
  if (/^05\d{8}$/.test(d)) return `972${d.slice(1)}`;
  if (/^9725\d{8}$/.test(d)) return d;
  return null;
};

async function uploadPhoto(uri: string | undefined) {
  if (!uri || uri.startsWith('http')) return uri ?? null;
  // Фото с телефона/браузера (локальный файл) → Storage, в базу пишем ссылку
  const blob = await (await fetch(uri)).arrayBuffer();
  const path = `teachers/${Date.now()}.jpg`;
  const up = await db().storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
  if (up.error) throw new Error(`photo: ${up.error.message}`);
  return db().storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

export const remote = {
  saveSettings: (r: Rules, p: Prices, studioName: string, myProfileId: string | null, adminName: string) => Promise.all([
    run(db().from('studio_settings').upsert({ id: 1, studio_name: studioName, rules: r, prices: p, updated_at: new Date().toISOString() }), 'settings'),
    myProfileId ? run(db().from('profiles').update({ first_name: adminName, last_name: null }).eq('id', myProfileId), 'admin name') : null,
  ]),
  addHall: (h: Hall) => run(db().from('halls').insert({ name: h.name.en, name_ru: h.name.ru, name_he: h.name.he, business_id: h.business || null, color: h.color }), 'hall'),
  removeHall: (id: string) => run(db().from('halls').delete().eq('id', id), 'hall'),
  setHallBusiness: (id: string, business: string) => run(db().from('halls').update({ business_id: business }).eq('id', id), 'hall'),
  setHallTelegram: (id: string, chat: string) => run(db().from('halls').update({ telegram_chat_id: chat.trim() || null }).eq('id', id), 'hall telegram'),
  renameBusiness: (id: string, name: string) => run(db().from('businesses').update({ name }).eq('id', id), 'business'),
  addStyle: (name: string) => run(db().from('styles').insert({ name }), 'style'),
  removeStyle: (name: string) => run(db().from('styles').delete().eq('name', name), 'style'),

  // notify → база отправит (или нет) сообщение в Telegram-группу зала (триггер в 0003)
  async cancelSession(id: string, notify: boolean) {
    await run(db().from('class_sessions').update({ notify_students: notify }).eq('id', id), 'session');
    // Отмена студией: каждой записанной занятие возвращается и +7 дней к сроку (функция из 0001)
    await run(db().rpc('cancel_session', { p_session_id: id, p_reason: null }), 'cancel');
  },
  moveSession: (id: string, notify: boolean) =>
    run(db().from('class_sessions').update({ status: 'moved', notify_students: notify }).eq('id', id), 'session'),
  replaceTeacher: (id: string, teacher: string, original: string | undefined, notify: boolean) =>
    run(db().from('class_sessions').update({ substitute_teacher_id: teacher === original ? null : teacher, notify_students: notify }).eq('id', id), 'session'),

  setVeteran: (id: string, veteran: boolean) => run(db().from('profiles').update({ is_veteran: veteran }).eq('id', id), 'student'),
  addMembership: (m: { student_id: string; style: string; hall_id: string; plan: number; price: number; payment_method: string }) =>
    run(db().rpc('admin_add_subscription', {
      p_student_id: m.student_id, p_style_id: styleId(m.style), p_hall_id: m.hall_id, p_lessons: m.plan, p_price: m.price, p_method: m.payment_method,
    }), 'membership'),
  setBalance: (subscriptionId: string, balance: number) =>
    run(db().rpc('admin_set_balance', { p_subscription_id: subscriptionId, p_balance: balance }), 'balance'),
  freeze: (subscriptionId: string, days: number, requestId?: string) =>
    run(db().rpc('admin_freeze', { p_subscription_id: subscriptionId, p_days: days, p_request_id: requestId ?? null }), 'freeze'),
  declineFreezeRequest: (id: string) => run(db().from('freeze_requests').update({ status: 'declined' }).eq('id', id), 'freeze request'),
  announce: (audience: string, body: string, created_by: string | null) => run(db().from('announcements').insert({ audience, body, created_by }), 'announcement'),

  // Новый преподаватель = приглашение (staff_invites). Когда она войдёт/зарегистрируется с этим
  // телефоном или email, база сама даст ей роль teacher, имя, стили и фото.
  async saveTeacher(t: Teacher) {
    const photo_url = await uploadPhoto(t.photoUri);
    if (!t.id.startsWith(INVITE) && /^[0-9a-f-]{36}$/i.test(t.id)) {
      await run(db().from('profiles').update({ first_name: t.name, last_name: null, email: t.email || null, teacher_styles: t.styles, photo_url }).eq('id', t.id), 'teacher');
      return;
    }
    const phone = authPhone(t.phone);
    if (!phone) throw new Error('Для приглашения преподавателя нужен телефон вида 05X-XXX-XXXX');
    if (t.id.startsWith(INVITE) && t.id !== INVITE + phone) await run(db().from('staff_invites').delete().eq('phone', t.id.slice(INVITE.length)), 'invite');
    await run(db().from('staff_invites').upsert({
      phone, role: 'teacher', first_name: t.name, email: t.email?.trim().toLowerCase() || null, teacher_styles: t.styles, photo_url,
    }), 'invite');
  },
  // Убрать преподавателя: приглашение удаляем, у зарегистрированной снимаем роль (история занятий остаётся)
  removeTeacher: (id: string) => id.startsWith(INVITE)
    ? run(db().from('staff_invites').delete().eq('phone', id.slice(INVITE.length)), 'invite')
    : run(db().from('profiles').update({ role: 'student' }).eq('id', id), 'teacher'),
};
