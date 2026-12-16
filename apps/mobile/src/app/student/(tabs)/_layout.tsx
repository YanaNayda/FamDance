import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { tabIcon } from '../../../components/TabIcon';
import { tabScreenOptions } from '../../../components/tabOptions';

export default function StudentTabs() {
  const { t } = useTranslation();
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen name="schedule" options={{ title: t('tabs.schedule'), tabBarIcon: tabIcon('calendar-outline') }} />
      <Tabs.Screen name="buy" options={{ title: t('tabs.buy'), tabBarIcon: tabIcon('bag-outline') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person-outline') }} />
    </Tabs>
  );
}
