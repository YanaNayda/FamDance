// Вкладки администратора: Обзор · Расписание · Ученицы · Преподаватели · Отчёты · Настройки.
// JS-вкладки (expo-router/js-tabs) — одинаково работают на телефоне и в браузере.
// AdminProvider — общее состояние админки для всех вкладок.
// AdminGate — вход через Supabase; данные защищает RLS в базе.
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { FAM } from '@/constants/fam';
import { AdminGate } from '@/features/admin/admin-gate';
import { AdminProvider } from '@/features/admin/store';
import { Icon, type IconName } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} color={color} size={24} />;
  };

export default function AdminTabs() {
  const { t } = useI18n();
  return (
    <AdminProvider>
      <AdminGate>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: FAM.primary,
          tabBarInactiveTintColor: FAM.muted,
          tabBarStyle: { backgroundColor: FAM.surface, borderTopColor: FAM.line },
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        }}>
        <Tabs.Screen name="index" options={{ title: t('tabs.overview'), tabBarIcon: icon('grid') }} />
        <Tabs.Screen name="schedule" options={{ title: t('tabs.schedule'), tabBarIcon: icon('calendar') }} />
        <Tabs.Screen name="students" options={{ title: t('tabs.students'), tabBarIcon: icon('users') }} />
        <Tabs.Screen name="teachers" options={{ title: t('tabs.teachers'), tabBarIcon: icon('teacher') }} />
        <Tabs.Screen name="reports" options={{ title: t('tabs.reports'), tabBarIcon: icon('chart') }} />
        <Tabs.Screen name="settings" options={{ title: t('tabs.settings'), tabBarIcon: icon('sliders') }} />
      </Tabs>
      </AdminGate>
    </AdminProvider>
  );
}
