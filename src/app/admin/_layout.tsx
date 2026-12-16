// Вкладки администратора: Обзор · Расписание · Ученицы · Отчёты · Настройки.
// JS-вкладки (а не NativeTabs) — одинаково работают на телефоне и в браузере для демо.
// Проверку роли (только admin) добавим с входом через Supabase:
// в корневом _layout — <Stack.Protected guard={role === 'admin'}>.
import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';

import { FAM } from '@/constants/fam';

const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;
  };

export default function AdminTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: FAM.primary,
        tabBarInactiveTintColor: FAM.muted,
        tabBarStyle: { backgroundColor: FAM.surface, borderTopColor: FAM.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Обзор', tabBarIcon: icon('▦') }} />
      <Tabs.Screen name="schedule" options={{ title: 'Расписание', tabBarIcon: icon('▤') }} />
      <Tabs.Screen name="students" options={{ title: 'Ученицы', tabBarIcon: icon('☺') }} />
      <Tabs.Screen name="reports" options={{ title: 'Отчёты', tabBarIcon: icon('▥') }} />
      <Tabs.Screen name="settings" options={{ title: 'Настройки', tabBarIcon: icon('⚙') }} />
    </Tabs>
  );
}
