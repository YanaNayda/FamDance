import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { RoleGuard } from '../../components/RoleGuard';
import { tabIcon } from '../../components/TabIcon';
import { tabScreenOptions } from '../../components/tabOptions';

export default function TeacherLayout() {
  const { t } = useTranslation();
  return (
    <RoleGuard role="teacher">
      <Tabs screenOptions={tabScreenOptions}>
        <Tabs.Screen name="index" options={{ title: t('tabs.today'), tabBarIcon: tabIcon('today-outline') }} />
        <Tabs.Screen name="month" options={{ title: t('tabs.month'), tabBarIcon: tabIcon('stats-chart-outline') }} />
        <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon('person-outline') }} />
        <Tabs.Screen name="attendance/[id]" options={{ href: null }} />
      </Tabs>
    </RoleGuard>
  );
}
