import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/features/classes/tabs';
import { useI18n } from '@/i18n';

export default function StudentTabs() {
  const { t } = useI18n();
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="schedule" options={{ title: t('tabs.schedule'), tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="buy" options={{ title: t('tabs.buy'), tabBarIcon: tabIcon('bag') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
