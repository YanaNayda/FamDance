import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/features/classes/tabs';
import { useI18n } from '@/i18n';

export default function TeacherTabs() {
  const { t } = useI18n();
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: t('tabs.today'), tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="month" options={{ title: t('tabs.month'), tabBarIcon: tabIcon('chart') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
