// Временный экран выбора роли для хакатона — заменится экраном входа (SMS/WhatsApp-код).
// Здесь же можно сразу выбрать язык.
import { Link, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAM } from '@/constants/fam';
import { LanguageSwitcher } from '@/features/admin/language-switcher';
import { useI18n } from '@/i18n';

const ROLES = [
  { href: '/admin' as Href, label: 'role.admin' },
  { href: '/teacher' as Href, label: 'role.teacher' },
  { href: '/student' as Href, label: 'role.student' },
] as const;

export default function RolePicker() {
  const { t } = useI18n();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FAM.bg, padding: 24, justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontSize: 32, fontWeight: '700', color: FAM.primary, textAlign: 'center' }}>FAM Dance</Text>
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
