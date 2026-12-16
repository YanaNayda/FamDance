import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { RoleGuard } from '../../components/RoleGuard';
import { tabIcon } from '../../components/TabIcon';
import { tabScreenOptions } from '../../components/tabOptions';

export default function AdminLayout() {
  const { t } = useTranslation();
  return (
    <RoleGuard role="admin">
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen name="index" options={{ title: t('tabs.overview'), tabBarIcon: tabIcon('grid-outline') }} />
        <Tabs.Screen name="schedule" options={{ title: t('tabs.schedule'), tabBarIcon: tabIcon('calendar-outline') }} />
        <Tabs.Screen name="students" options={{ title: t('tabs.students'), tabBarIcon: tabIcon('people-outline') }} />
        <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person-outline') }} />
      </Tabs>
    </RoleGuard>
  );
}
