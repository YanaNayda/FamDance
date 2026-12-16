// Пускает в админку только после входа (когда подключён Supabase).
// Это удобство для экрана; настоящая защита — RLS в базе: не-админ всё равно не получит данные.
// Вход общий для всех ролей (/login, код dorav32). Здесь только: не вошла → на /login, не админ → на старт.
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { useI18n } from '@/i18n';

import { useAdmin } from './store';
import { Button, Card } from './ui';

export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { mode, error, signOut, reload } = useAdmin();

  if (mode === 'demo' || mode === 'live') return <>{children}</>;

  const wrap = { flex: 1, backgroundColor: FAM.bg, justifyContent: 'center' as const, padding: 24, gap: 14 };

  if (mode === 'loading') {
    return <View style={wrap}><ActivityIndicator color={FAM.primary} size="large" /></View>;
  }

  if (mode === 'error') {
    return (
      <View style={wrap}>
        <Card>
          <Text style={{ fontSize: 17, fontWeight: '700', color: FAM.text }}>{t('auth.error')}</Text>
          <Text style={{ color: FAM.danger }}>{error}</Text>
        </Card>
        <Button label={t('auth.retry')} onPress={reload} />
        <Button label={t('auth.signOut')} kind="secondary" onPress={signOut} />
      </View>
    );
  }

  return <Redirect href="/login" />;
}
