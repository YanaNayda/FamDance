// Временный экран выбора роли для хакатона — заменится экраном входа (SMS/WhatsApp-код).
// Здесь же можно сразу выбрать язык.
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAM } from '@/constants/fam';
import { LanguageSwitcher } from '@/features/admin/language-switcher';
import { useI18n } from '@/i18n';

export default function RolePicker() {
  const { t } = useI18n();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FAM.bg, padding: 24, justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontSize: 32, fontWeight: '700', color: FAM.primary, textAlign: 'center' }}>FAM Dance</Text>
      <Text style={{ fontSize: 14, color: FAM.muted, textAlign: 'center', marginBottom: 16 }}>{t('role.title')}</Text>

      <Link href="/admin" asChild>
        <Pressable style={{ backgroundColor: FAM.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ color: FAM.white, fontSize: 16, fontWeight: '600' }}>{t('role.admin')}</Text>
        </Pressable>
      </Link>
      {(['role.teacher', 'role.student'] as const).map((k) => (
        <View key={k} style={{ borderRadius: 14, paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: FAM.line }}>
          <Text style={{ color: FAM.muted, fontSize: 16, fontWeight: '600' }}>{t(k)} · {t('role.soon')}</Text>
        </View>
      ))}

      <View style={{ marginTop: 24, gap: 8, alignItems: 'center' }}>
        <Text style={{ fontSize: 13, color: FAM.muted }}>{t('lang.label')}</Text>
        <LanguageSwitcher />
      </View>
    </SafeAreaView>
  );
}
