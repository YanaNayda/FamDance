// Общий вход для всех ролей (код коллеги dorav32, перенесён из fam-studio-app).
// Сессия Supabase + профиль из таблицы profiles. Роль берётся ТОЛЬКО из базы (profiles.role),
// приложение её не выбирает — так нельзя «зайти админом», просто нажав кнопку.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import i18n, { type Lang } from '@/features/auth/i18n';
import { supabase } from '@/lib/supabase';

export type Role = 'student' | 'teacher' | 'admin';

export interface Profile {
  id: string;
  role: Role;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  language: string;
  waiver_accepted_at: string | null;
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  setLanguage: (lang: Lang) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!!supabase);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s || !supabase) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('id, role, phone, first_name, last_name, email, language, waiver_accepted_at')
      .eq('id', s.user.id)
      .single();
    if (data) setProfile(data as Profile);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Не ждём запросы внутри колбэка (может заблокировать auth lock)
      setTimeout(() => loadProfile(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const value: AuthState = {
    session,
    profile,
    loading,
    refreshProfile: () => loadProfile(session),
    setLanguage: async (lang) => {
      await i18n.changeLanguage(lang);
      if (session && supabase) await supabase.rpc('set_language', { p_language: lang });
      setProfile((p) => (p ? { ...p, language: lang } : p));
    },
    signOut: async () => {
      await supabase?.auth.signOut();
      setProfile(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}

/** Сотрудникам имя приходит из приглашения; ученица заполняет анкету и принимает заявление. */
export function needsOnboarding(p: Profile) {
  return p.role === 'student' ? !p.waiver_accepted_at || !p.first_name : false;
}
