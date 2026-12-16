// Профиль (S11) — общий для ученицы и преподавателя
import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { LanguageSwitcher } from '@/features/admin/language-switcher';
import { Button, Card, Header, s, Screen } from '@/features/admin/ui';
import { Line } from '@/features/classes/line';
import { useI18n } from '@/i18n';

export function ProfileScreen({ name, phone, role }: { name: string; phone: string; role: 'student' | 'teacher' }) {
  const { t } = useI18n();
  return (
    <Screen>
      <Header title={t('tabs.profile')} />
      <ScrollView contentContainerStyle={s.content}>
        <Card>
          <Line style={s.section}>{name}</Line>
          <Line style={s.sub}>{phone}</Line>
          <Line style={s.sub}>{t(`role.${role}`)}</Line>
        </Card>
        <Line style={s.section}>{t('lang.label')}</Line>
        <LanguageSwitcher />
        {/* Пока нет общего входа — возвращаемся к выбору роли */}
        <Button kind="secondary" label={t('auth.signOut')} onPress={() => router.replace('/')} />
      </ScrollView>
    </Screen>
  );
}
