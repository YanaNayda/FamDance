// Стартовый экран.
//  • Supabase подключён → решает база: нет входа → /login, анкета не заполнена → /onboarding,
//    иначе раздел по роли из profiles.role (admin / teacher / student).
//  • Ключей нет (демо) → ручной выбор роли, всё на тестовых данных.
import { Link, Redirect, type Href } from 'expo-router';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAM } from '@/constants/fam';
import { LanguageSwitcher } from '@/features/admin/language-switcher';
import { useI18n } from '@/i18n';
import { needsOnboarding, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

const HOME: Record<string, Href> = { admin: '/admin' as Href, teacher: '/teacher' as Href, student: '/student' as Href };

const ROLES = [
  { href: HOME.admin, label: 'role.admin' },
  { href: HOME.teacher, label: 'role.teacher' },
  { href: HOME.student, label: 'role.student' },
] as const;

export default function Start() {
  const { session, profile, loading } = useAuth();
  if (!supabase) return <RolePicker />;
  if (loading || (session && !profile)) {
    return (
      <View style={{ flex: 1, backgroundColor: FAM.bg, justifyContent: 'center' }}>
        <ActivityIndicator color={FAM.primary} size="large" />
      </View>
    );
  }
  if (!session || !profile) return <Redirect href="/login" />;
  if (needsOnboarding(profile)) return <Redirect href="/onboarding" />;
  return <Redirect href={HOME[profile.role] ?? HOME.student} />;
}

function RolePicker() {
  const { t } = useI18n();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FAM.bg, padding: 24, justifyContent: 'center', gap: 12 }}>
      <Image source={require('@/assets/images/brand/fam-logo.png')} style={{ width: 180, height: 163, alignSelf: 'center' }} resizeMode="contain" />
      <Text style={{ fontSize: 14, color: FAM.muted, textAlign: 'center', marginBottom: 16 }}>{t('role.title')}</Text>

      {ROLES.map(({ href, label }) => (
        <Link key={label} href={href} asChild>
          <Pressable style={{ backgroundColor: FAM.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
            <Text style={{ color: FAM.white, fontSize: 16, fontWeight: '600' }}>{t(label)}</Text>
          </Pressable>
        </Link>
      ))}

      <View style={{ marginTop: 24, gap: 8, alignItems: 'center' }}>
        <Text style={{ fontSize: 13, color: FAM.muted }}>{t('lang.label')}</Text>
        <LanguageSwitcher />
      </View>
    </SafeAreaView>
  );
}
