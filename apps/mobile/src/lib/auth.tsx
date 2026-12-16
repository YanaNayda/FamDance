import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { hasBackend, supabase } from './supabase';

export type Role = 'student' | 'teacher' | 'admin';

export interface Profile {
  id: string;
  role: Role;
  fullName: string;
  phone: string;
  rulesAcceptedAt: string | null;
}

interface AuthState {
  loading: boolean;
  profile: Profile | null;
  /** Step 1 of SMS login. */
  sendCode(phone: string): Promise<void>;
  /** Step 2 of SMS login. */
  verifyCode(phone: string, code: string): Promise<void>;
  /** Dev mode only: log in as a fake user with the given role. */
  devLogin(role: Role): void;
  acceptRules(): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const DEV_USERS: Record<Role, Profile> = {
  student: { id: 'dev-student', role: 'student', fullName: 'Maya', phone: '+972500000001', rulesAcceptedAt: null },
  teacher: { id: 'dev-teacher', role: 'teacher', fullName: 'Natali Gitelman', phone: '+972500000002', rulesAcceptedAt: '2026-01-01' },
  admin: { id: 'dev-admin', role: 'admin', fullName: 'Valeria', phone: '+972500000003', rulesAcceptedAt: '2026-01-01' },
};

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase!.from('profiles').select('id, role, full_name, phone, rules_accepted_at').eq('id', userId).maybeSingle();
  if (!data) return null;
  return { id: data.id, role: data.role, fullName: data.full_name, phone: data.phone, rulesAcceptedAt: data.rules_accepted_at };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(hasBackend);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setProfile(await loadProfile(data.session.user.id));
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setProfile(session ? await loadProfile(session.user.id) : null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      profile,
      async sendCode(phone) {
        if (!supabase) return;
        const { error } = await supabase.auth.signInWithOtp({ phone });
        if (error) throw error;
      },
      async verifyCode(phone, code) {
        if (!supabase) return;
        const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'sms' });
        if (error) throw error;
      },
      devLogin(role) {
        setProfile(DEV_USERS[role]);
      },
      async acceptRules() {
        const now = new Date().toISOString();
        if (supabase && profile) await supabase.from('profiles').update({ rules_accepted_at: now }).eq('id', profile.id);
        setProfile((p) => (p ? { ...p, rulesAcceptedAt: now } : p));
      },
      async signOut() {
        if (supabase) await supabase.auth.signOut();
        setProfile(null);
      },
    }),
    [loading, profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
