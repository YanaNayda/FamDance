// Общее состояние админки: одно на все вкладки, чтобы изменение на одной было видно на других.
// Настройки и профиль сохраняются на устройстве (AsyncStorage). Позже всё это поедет в Supabase:
// каждая функция ниже станет вызовом RPC, а интерфейс не изменится.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_PRICES, DEFAULT_RULES, type Prices, type Rules } from '@/constants/studio-rules';
import type { TKey } from '@/i18n/translations';

import { SESSIONS, STUDENTS, TEACHERS, type ClassSession, type Student, type Teacher, type TeacherId } from './mock-data';

export type Profile = { adminName: string; studioName: string };
export type Notification = { id: string; key: TKey; vars?: Record<string, string | number>; at: number; read: boolean };
type Resolved = { freeze?: 'approved' | 'declined'; unmarked?: boolean; sms?: boolean };

const SETTINGS_KEY = 'fam.admin.settings';
const PROFILE_KEY = 'fam.admin.profile';
const TEACHERS_KEY = 'fam.admin.teachers';
const DEFAULT_PROFILE: Profile = { adminName: 'Яна', studioName: 'FAM Dance Studio' };

type Ctx = {
  rules: Rules;
  prices: Prices;
  profile: Profile;
  saveSettings: (rules: Rules, prices: Prices, profile: Profile) => Promise<void>;
  sessions: ClassSession[];
  cancelSession: (id: string, notify: boolean, cls: string) => void;
  moveSession: (id: string, notify: boolean, cls: string) => void;
  replaceTeacher: (id: string, teacher: TeacherId, notify: boolean, cls: string, teacherName: string) => void;
  students: Student[];
  resolved: Resolved;
  resolveFreeze: (approved: boolean, name: string) => void;
  saveAttendance: (cls: string, came: number) => void;
  sendSms: (count: number) => void;
  remind: (name: string) => void;
  notifications: Notification[];
  unread: number;
  markAllRead: () => void;
  teachers: Teacher[];
  teacherName: (id?: TeacherId) => string;
  saveTeacher: (t: Teacher) => void; // добавить или обновить
  removeTeacher: (id: TeacherId) => void;
};

const AdminContext = createContext<Ctx | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [rules, setRules] = useState<Rules>(DEFAULT_RULES);
  const [prices, setPrices] = useState<Prices>(DEFAULT_PRICES);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [sessions, setSessions] = useState<ClassSession[]>(SESSIONS);
  const [students, setStudents] = useState<Student[]>(STUDENTS);
  const [resolved, setResolved] = useState<Resolved>({});
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>(TEACHERS);

  const persistTeachers = (list: Teacher[]) => {
    setTeachers(list);
    AsyncStorage.setItem(TEACHERS_KEY, JSON.stringify(list)).catch(() => {});
  };

  // Загружаем сохранённые настройки, профиль и преподавателей
  useEffect(() => {
    AsyncStorage.getItem(TEACHERS_KEY).then((v) => { if (v) setTeachers(JSON.parse(v) as Teacher[]); }).catch(() => {});
    AsyncStorage.multiGet([SETTINGS_KEY, PROFILE_KEY]).then(([[, s], [, p]]) => {
      if (s) {
        const saved = JSON.parse(s) as { rules: Rules; prices: Prices };
        setRules({ ...DEFAULT_RULES, ...saved.rules });
        setPrices({ ...DEFAULT_PRICES, ...saved.prices });
      }
      if (p) setProfile({ ...DEFAULT_PROFILE, ...(JSON.parse(p) as Profile) });
    }).catch(() => {});
  }, []);

  const notify = useCallback((key: TKey, vars?: Notification['vars']) => {
    setNotifications((prev) => [{ id: String(Date.now() + Math.random()), key, vars, at: Date.now(), read: false }, ...prev]);
  }, []);

  const value = useMemo<Ctx>(() => {
    const patch = (id: string, change: Partial<ClassSession>) =>
      setSessions((prev) => prev.map((x) => (x.id === id ? { ...x, ...change } : x)));
    const bookedOf = (id: string) => sessions.find((x) => x.id === id)?.booked ?? 0;

    return {
      rules, prices, profile, sessions, students, resolved, notifications,
      unread: notifications.filter((n) => !n.read).length,

      async saveSettings(r, pr, pf) {
        setRules(r); setPrices(pr); setProfile(pf);
        await AsyncStorage.multiSet([[SETTINGS_KEY, JSON.stringify({ rules: r, prices: pr })], [PROFILE_KEY, JSON.stringify(pf)]]);
        notify('notif.settings');
      },
      cancelSession(id, push, cls) {
        patch(id, { status: 'cancelled' });
        if (push) notify('notif.cancelled', { n: bookedOf(id), cls });
      },
      moveSession(id, push, cls) {
        patch(id, { status: 'moved' });
        if (push) notify('notif.moved', { n: bookedOf(id), cls });
      },
      replaceTeacher(id, teacher, push, cls, teacherName) {
        const cur = sessions.find((x) => x.id === id);
        patch(id, { teacher, replacedTeacher: cur?.replacedTeacher ?? cur?.teacher });
        if (push) notify('notif.replaced', { n: bookedOf(id), cls, name: teacherName });
      },
      resolveFreeze(approved, name) {
        setResolved((r) => ({ ...r, freeze: approved ? 'approved' : 'declined' }));
        setStudents((prev) => prev.map((s) => (s.id === 'u3' ? { ...s, badge: approved ? { key: 'badge.freeze', tone: 'success' } : undefined } : s)));
        notify(approved ? 'notif.freezeApproved' : 'notif.freezeDeclined', { name });
      },
      saveAttendance(cls, came) {
        setResolved((r) => ({ ...r, unmarked: true }));
        notify('notif.attendance', { cls, n: came });
      },
      sendSms(count) {
        setResolved((r) => ({ ...r, sms: true }));
        notify('notif.sms', { n: count });
      },
      remind(name) {
        notify('notif.reminder', { name });
      },
      markAllRead() {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      },
      teachers,
      teacherName: (id) => teachers.find((t) => t.id === id)?.name ?? '—',
      saveTeacher(t) {
        const exists = teachers.some((x) => x.id === t.id);
        persistTeachers(exists ? teachers.map((x) => (x.id === t.id ? t : x)) : [...teachers, t]);
      },
      removeTeacher(id) {
        persistTeachers(teachers.filter((x) => x.id !== id));
      },
    };
     
  }, [rules, prices, profile, sessions, students, resolved, notifications, notify, teachers]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside <AdminProvider>');
  return ctx;
}
