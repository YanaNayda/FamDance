// Пускает в раздел только нужную роль. Нет входа → /login, другая роль → на стартовый экран (он отправит куда надо).
// Это удобство для экранов; данные всё равно защищает RLS в базе.
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { useAuth, type Role } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (!supabase) return <>{children}</>; // демо-режим без базы
  if (loading || (session && !profile)) {
    return <View style={{ flex: 1, backgroundColor: FAM.bg, justifyContent: 'center' }}><ActivityIndicator color={FAM.primary} /></View>;
  }
  if (!session) return <Redirect href="/login" />;
  // Админ может открыть любой раздел («посмотреть как преподаватель / ученица»)
  if (profile?.role !== role && profile?.role !== 'admin') return <Redirect href="/" />;
  return <>{children}</>;
}
