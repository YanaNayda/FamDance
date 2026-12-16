// Общее состояние админки: одно на все вкладки, чтобы изменение на одной было видно на других.
//
// Два режима:
//  • Supabase подключён (.env.local) → после входа все данные грузятся из базы (remote.ts),
//    каждое изменение сразу пишется в базу. Права проверяет база (RLS), не экран.
//  • Ключей нет → демо-режим на тестовых данных (mock-data.ts), изменения хранятся на устройстве.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_PRICES, DEFAULT_RULES, type Prices, type Rules } from '@/constants/studio-rules';
import type { Localized } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { supabase } from '@/lib/supabase';

import {
  BUSINESSES, HALLS, HALL_COLORS, REVENUE_BY_HALL, SESSIONS, STUDENTS, STYLES, TEACHERS, TEMPLATE,
  type Business, type ClassSession, type Hall, type HallId, type Membership, type Student, type Teacher, type TeacherId, type TemplateClass,
} from './mock-data';
import { loadAll, remote } from './remote';

export type Profile = { adminName: string; studioName: string };
export type Notification = { id: string; key: TKey; vars?: Record<string, string | number>; at: number; read: boolean };
export type PaymentMethod = 'cash' | 'bit' | 'paybox' | 'bank';
type Resolved = { unmarked?: boolean };
export type Mode = 'demo' | 'login' | 'loading' | 'live' | 'error';

const K = {
  settings: 'fam.admin.settings', profile: 'fam.admin.profile', teachers: 'fam.admin.teachers', halls: 'fam.admin.halls',
  styles: 'fam.admin.styles', businesses: 'fam.admin.businesses', students: 'fam.admin.students',
};
const DEFAULT_PROFILE: Profile = { adminName: 'Яна', studioName: 'FAM Dance Studio' };
const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

// useState, который в демо-режиме сохраняется на устройство и загружается при старте
function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    if (supabase) return; // данные придут из базы
    AsyncStorage.getItem(key).then((v) => { if (v) setValue(JSON.parse(v) as T); }).catch(() => {});
  }, [key]);
  const set = useCallback((v: T) => {
    setValue(v);
    if (!supabase) AsyncStorage.setItem(key, JSON.stringify(v)).catch(() => {});
  }, [key]);
  return [value, set] as const;
}

type Ctx = {
  mode: Mode;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  reload: () => void;
  rules: Rules;
  prices: Prices;
  profile: Profile;
  saveSettings: (rules: Rules, prices: Prices, profile: Profile) => Promise<void>;
  halls: Hall[];
  hallName: (id: HallId) => Localized; // экран выбирает язык через pick()
  hallColor: (id: HallId) => string;
  addHall: (name: string, business: string) => void;
  removeHall: (id: HallId) => void;
  setHallBusiness: (id: HallId, business: string) => void;
  setHallTelegram: (id: HallId, chat: string) => void;
  businesses: Business[];
  renameBusiness: (id: string, name: string) => void;
  styles: string[];
  addStyle: (name: string) => void;
  removeStyle: (name: string) => void;
  template: TemplateClass[];
  sessions: ClassSession[];
  cancelSession: (id: string, notify: boolean, cls: string) => void;
  moveSession: (id: string, notify: boolean, cls: string) => void;
  replaceTeacher: (id: string, teacher: TeacherId, notify: boolean, cls: string, teacherName: string) => void;
  students: Student[];
  revenueByHall: Record<HallId, number>;
  setVeteran: (studentId: string, veteran: boolean) => void;
  addMembership: (studentId: string, m: Omit<Membership, 'id' | 'lessonsLeft' | 'daysLeft'>, price: number, method: PaymentMethod, methodLabel: string, name: string) => void;
  setBalance: (studentId: string, membershipId: string, lessonsLeft: number, name: string) => void;
  freezeMembership: (studentId: string, membershipId: string, days: number, name: string) => void;
  resolved: Resolved;
  resolveFreeze: (studentId: string, approved: boolean, name: string) => void;
  saveAttendance: (cls: string, came: number) => void;
  remind: (name: string) => void;
  announce: (audience: HallId | 'all', text: string, count: number) => void;
  notifications: Notification[];
  unread: number;
  markAllRead: () => void;
  teachers: Teacher[];
  teacherName: (id?: TeacherId) => string;
  saveTeacher: (t: Teacher) => void;
  removeTeacher: (id: TeacherId) => void;
};

const AdminContext = createContext<Ctx | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = usePersisted<{ rules: Rules; prices: Prices }>(K.settings, { rules: DEFAULT_RULES, prices: DEFAULT_PRICES });
  const [profile, setProfile] = usePersisted<Profile>(K.profile, DEFAULT_PROFILE);
  const [teachers, setTeachers] = usePersisted<Teacher[]>(K.teachers, TEACHERS);
  const [halls, setHalls] = usePersisted<Hall[]>(K.halls, HALLS);
  const [styles, setStyles] = usePersisted<string[]>(K.styles, STYLES);
  const [businesses, setBusinesses] = usePersisted<Business[]>(K.businesses, BUSINESSES);
  const [students, setStudents] = usePersisted<Student[]>(K.students, STUDENTS);
  const [template, setTemplate] = useState<TemplateClass[]>(TEMPLATE);
  const [sessions, setSessions] = useState<ClassSession[]>(SESSIONS);
  const [revenueByHall, setRevenue] = useState<Record<HallId, number>>(REVENUE_BY_HALL);
  const [resolved, setResolved] = useState<Resolved>({});
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<Mode>(supabase ? 'loading' : 'demo');
  const [error, setError] = useState<string | null>(null);
  const [myProfileId, setMyProfileId] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // +1 → перезагрузить данные из базы

  const rules = useMemo(() => ({ ...DEFAULT_RULES, ...settings.rules }), [settings.rules]);
  const prices = useMemo(() => ({ ...DEFAULT_PRICES, ...settings.prices }), [settings.prices]);

  // Следим за входом/выходом
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setMode('login'); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) setMode('login'); });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Есть вход → грузим всё из базы
  useEffect(() => {
    if (!supabase || !session) return;
    let alive = true;
    loadAll(session.user.id)
      .then((d) => {
        if (!alive) return;
        setMyProfileId(d.myProfileId);
        setProfile({ adminName: d.adminName, studioName: d.studioName });
        setSettings({ rules: d.rules, prices: d.prices });
        setBusinesses(d.businesses); setHalls(d.halls); setStyles(d.styles); setTeachers(d.teachers);
        setTemplate(d.template); setSessions(d.sessions); setStudents(d.students); setRevenue(d.revenueByHall);
        setError(null); setMode('live');
      })
      .catch((e: Error) => { if (alive) { setError(e.message); setMode('error'); } });
    return () => { alive = false; };
  }, [session, version, setProfile, setSettings, setBusinesses, setHalls, setStyles, setTeachers, setStudents]);

  const notify = useCallback((key: TKey, vars?: Notification['vars']) => {
    setNotifications((prev) => [{ id: String(Date.now() + Math.random()), key, vars, at: Date.now(), read: false }, ...prev]);
  }, []);

  const value = useMemo<Ctx>(() => {
    const live = mode === 'live';
    // Запись в базу: при ошибке показываем её и перечитываем данные, чтобы экран не врал
    const sync = (p: () => Promise<unknown>, reloadAfter = false) => {
      if (!live) return;
      p().then(() => { if (reloadAfter) setVersion((v) => v + 1); })
        .catch((e: Error) => { setError(e.message); setVersion((v) => v + 1); });
    };
    const patchSession = (id: string, change: Partial<ClassSession>) =>
      setSessions((prev) => prev.map((x) => (x.id === id ? { ...x, ...change } : x)));
    const bookedOf = (id: string) => sessions.find((x) => x.id === id)?.booked ?? 0;
    const patchStudent = (id: string, fn: (s: Student) => Student) => setStudents(students.map((s) => (s.id === id ? fn(s) : s)));
    const applyFreeze = (sid: string, mid: string, d: number) => patchStudent(sid, (s) => ({
      ...s, freezeRequest: undefined,
      memberships: s.memberships.map((m) => (m.id === mid ? { ...m, frozenDays: d, daysLeft: m.daysLeft + d - (m.frozenDays ?? 0) } : m)),
    }));
    const hall = (id: HallId) => halls.find((h) => h.id === id);

    return {
      mode, error, rules, prices, profile, sessions, students, resolved, notifications, teachers, halls, styles, businesses, template, revenueByHall,
      unread: notifications.filter((n) => !n.read).length,

      async signIn(email, password) {
        setError(null);
        const { error: e } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
        if (e) setError(e.message); else setMode('loading');
      },
      async signOut() { await supabase?.auth.signOut(); },
      reload() { setMode('loading'); setVersion((v) => v + 1); },

      async saveSettings(r, pr, pf) {
        setSettings({ rules: r, prices: pr });
        setProfile(pf);
        sync(() => remote.saveSettings(r, pr, pf.studioName, myProfileId, pf.adminName));
        notify('notif.settings');
      },

      // ── залы, бизнесы, стили
      hallName: (id) => hall(id)?.name ?? { en: '—', ru: '—', he: '—' },
      hallColor: (id) => hall(id)?.color ?? '#A8A2BB',
      addHall(name, business) {
        const n = name.trim();
        if (!n) return;
        const h: Hall = { id: `h${Date.now()}`, name: { en: n, ru: n, he: n }, business, color: HALL_COLORS[halls.length % HALL_COLORS.length] };
        setHalls([...halls, h]);
        sync(() => remote.addHall(h));
      },
      removeHall(id) { setHalls(halls.filter((h) => h.id !== id)); sync(() => remote.removeHall(id)); },
      setHallBusiness(id, business) { setHalls(halls.map((h) => (h.id === id ? { ...h, business } : h))); sync(() => remote.setHallBusiness(id, business)); },
      setHallTelegram(id, chat) { setHalls(halls.map((h) => (h.id === id ? { ...h, telegramChatId: chat } : h))); sync(() => remote.setHallTelegram(id, chat)); },
      renameBusiness(id, name) { setBusinesses(businesses.map((b) => (b.id === id ? { ...b, name } : b))); sync(() => remote.renameBusiness(id, name)); },
      addStyle(name) {
        const n = name.trim();
        if (!n || styles.includes(n)) return;
        setStyles([...styles, n]);
        sync(() => remote.addStyle(n));
      },
      removeStyle(name) { setStyles(styles.filter((x) => x !== name)); sync(() => remote.removeStyle(name)); },

      // ── расписание
      cancelSession(id, push, cls) {
        patchSession(id, { status: 'cancelled' });
        sync(() => remote.patchSession(id, { status: 'cancelled', notify_students: push }));
        if (push) notify('notif.cancelled', { n: bookedOf(id), cls });
      },
      moveSession(id, push, cls) {
        patchSession(id, { status: 'moved' });
        sync(() => remote.patchSession(id, { status: 'moved', notify_students: push }));
        if (push) notify('notif.moved', { n: bookedOf(id), cls });
      },
      replaceTeacher(id, teacher, push, cls, teacherName) {
        const cur = sessions.find((x) => x.id === id);
        const replaced = cur?.replacedTeacher ?? cur?.teacher;
        patchSession(id, { teacher, replacedTeacher: replaced });
        sync(() => remote.patchSession(id, { teacher_id: teacher, replaced_teacher_id: replaced ?? null, notify_students: push }));
        if (push) notify('notif.replaced', { n: bookedOf(id), cls, name: teacherName });
      },

      // ── ученицы
      setVeteran(sid, veteran) { patchStudent(sid, (s) => ({ ...s, veteran })); sync(() => remote.setVeteran(sid, veteran)); },
      addMembership(sid, m, price, method, methodLabel, name) {
        const full: Membership = { ...m, id: `m${Date.now()}`, lessonsLeft: m.plan, daysLeft: rules.membershipDays };
        patchStudent(sid, (s) => ({ ...s, trialBooked: false, memberships: [...s.memberships, full] }));
        const business = hall(m.hall)?.business;
        sync(() => remote.addMembership({
          student_id: sid, style: m.style, hall_id: m.hall, plan: m.plan, valid_days: rules.membershipDays,
          price, payment_method: method, business_id: business && isUuid(business) ? business : null,
        }), true);
        notify('notif.membershipAdded', { name, plan: m.plan, style: m.style, price, method: methodLabel });
      },
      setBalance(sid, mid, lessonsLeft, name) {
        const n = Math.max(0, lessonsLeft);
        patchStudent(sid, (s) => ({ ...s, memberships: s.memberships.map((m) => (m.id === mid ? { ...m, lessonsLeft: n } : m)) }));
        sync(() => remote.setBalance(mid, n));
        notify('notif.balance', { name, n });
      },
      freezeMembership(sid, mid, days, name) {
        const d = Math.min(days, rules.freezeMaxDays);
        const req = students.find((s) => s.id === sid)?.freezeRequest;
        applyFreeze(sid, mid, d);
        sync(async () => {
          await remote.freeze(mid, d);
          if (req?.id) await remote.resolveFreezeRequest(req.id, 'approved');
        });
        notify('notif.frozen', { name, n: d });
      },
      resolveFreeze(sid, approved, name) {
        const st = students.find((s) => s.id === sid);
        const req = st?.freezeRequest;
        const mid = req?.membershipId ?? st?.memberships[0]?.id;
        if (approved && req && mid) {
          const d = Math.min(req.days, rules.freezeMaxDays);
          applyFreeze(sid, mid, d);
          sync(async () => {
            await remote.freeze(mid, d);
            if (req.id) await remote.resolveFreezeRequest(req.id, 'approved');
          });
        } else {
          patchStudent(sid, (s) => ({ ...s, freezeRequest: undefined }));
          if (req?.id) sync(() => remote.resolveFreezeRequest(req.id!, 'declined'));
        }
        notify(approved ? 'notif.freezeApproved' : 'notif.freezeDeclined', { name });
      },
      saveAttendance(cls, came) {
        setResolved((r) => ({ ...r, unmarked: true }));
        notify('notif.attendance', { cls, n: came });
      },
      remind(name) { notify('notif.reminder', { name }); },
      announce(audience, text, count) {
        sync(() => remote.announce(audience, text, myProfileId));
        notify('notif.announcement', { n: count, text });
      },

      markAllRead() { setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))); },

      // ── преподаватели
      teacherName: (id) => teachers.find((t) => t.id === id)?.name ?? '—',
      saveTeacher(t) {
        const exists = teachers.some((x) => x.id === t.id);
        setTeachers(exists ? teachers.map((x) => (x.id === t.id ? t : x)) : [...teachers, t]);
        sync(() => remote.saveTeacher(t, !exists || !isUuid(t.id)), true);
      },
      removeTeacher(id) { setTeachers(teachers.filter((x) => x.id !== id)); sync(() => remote.removeTeacher(id)); },
    };
  }, [mode, error, rules, prices, profile, sessions, students, resolved, notifications, teachers, halls, styles, businesses, template, revenueByHall,
    myProfileId, notify, setSettings, setProfile, setTeachers, setHalls, setStyles, setBusinesses, setStudents]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside <AdminProvider>');
  return ctx;
}
