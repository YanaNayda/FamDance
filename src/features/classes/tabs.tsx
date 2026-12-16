// Общий вид нижних вкладок ученицы и преподавателя (как в админке)
import type { ColorValue } from 'react-native';

import { FAM } from '@/constants/fam';
import { Icon, type IconName } from '@/features/admin/ui';

export const tabIcon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} color={color} size={24} />;
  };

export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: FAM.primary,
  tabBarInactiveTintColor: FAM.muted,
  tabBarStyle: { backgroundColor: FAM.surface, borderTopColor: FAM.line },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
} as const;
